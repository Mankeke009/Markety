from sqlalchemy import select
from sqlalchemy.orm import Session
from ..db import Store, User
from .contratos import Order
from .modelos import Sale, DatedStock
from .comun import Conflict, now
from .ofertas import cotizar
from .inventario import move, product
from .caja import require_open, change_balance


def line_amount(price: int, quantity: int, unit: str) -> int:
    """Los kilos se almacenan en gramos. Redondeo al peso por línea."""
    value = price * quantity
    return (value + 500) // 1000 if unit == "kg" else value


def checkout(db: Session, order: Order, user: User) -> Sale:
    existing = db.scalar(select(Sale).where(Sale.token == order.token))
    if existing:
        if existing.cashier != user.username or Order.model_validate(existing.receipt["order"]) != order:
            raise Conflict("La operación ya está registrada con otros datos.")
        return existing
    shift = require_open(db,order.shift_id)
    shift.version+=1
    if order.discount and user.role != "admin":
        raise Conflict("Solo el administrador puede autorizar descuentos.")
    items = {}
    lines = []
    subtotal = 0
    for line in order.lines:
        item = product(db, line.id)
        if item.id in items:
            raise Conflict("Agrupa las unidades del mismo producto.")
        if item.price != line.price:
            raise Conflict(f"Cambió el precio de {item.name}. Actualiza el carrito.")
        if item.unit != line.unit:
            raise Conflict("Revisa la unidad de venta. Actualiza el carrito.")
        amount = line_amount(item.price,line.quantity,item.unit)
        if amount < 1:
            raise Conflict("Aumenta el peso para que el importe sea al menos $1.")
        items[item.id] = item
        lines.append({**line.model_dump(), "code":item.code, "name":item.name,
                      "untracked":item.untracked, "category":item.category, "amount":amount})
        subtotal += amount
    oferta = cotizar(db,order.lines)
    if oferta["ahorro"] != order.ahorro:
        raise Conflict("Las ofertas cambiaron. Revisa el nuevo total antes de cobrar.")
    if order.ahorro and order.discount:
        raise Conflict("No puedes acumular ofertas y descuento manual.")
    for fila in lines:
        detalle = oferta["filas"][fila["id"]]
        fila.update(amount=detalle["importe"], ofertas=detalle["ofertas"])
    subtotal -= order.ahorro
    total = subtotal - order.discount
    if total <= 0 or total > 999999999999:
        raise Conflict("Revisa el descuento y el total a pagar.")
    if order.paid < total or (order.method != "Efectivo" and order.paid != total):
        raise Conflict("El monto recibido no corresponde al total.")
    settings = db.get(Store, 1).settings
    payments={order.method:total}
    if order.method=="Mixto":
        parts=order.parts or {}
        if len(parts)<2 or any(v<=0 for v in parts.values()) or sum(parts.values())!=total:
            raise Conflict("El pago mixto debe cubrir exactamente el total con dos o más medios.")
        payments=parts
    elif order.parts:
        raise Conflict("Selecciona pago mixto.")
    cost = None if any(p.cost is None for p in items.values()) else sum(
        line_amount(items[l.id].cost,l.quantity,l.unit) for l in order.lines)
    sale = Sale(shift_id=shift.id,cost=cost,token=order.token, cashier=user.username, created=now(), receipt={
        "payments":payments,
        "order":order.model_dump(), "lines":lines, "subtotal":subtotal, "total":total,
        "change":order.paid-total, "store":settings["name"], "footer":settings.get("receipt","")
    })
    db.add(sale)
    db.flush()
    if payments.get("Fiado"):
        name=change_balance(db,shift,user,order.customer_id,payments["Fiado"],"Fiado",sale=sale.id)
        sale.receipt={**sale.receipt,"customer":name}
    batches = []
    for line in order.lines:
        if items[line.id].untracked:
            continue
        batches.extend(move(db,items[line.id],-line.quantity,f"Venta #{sale.id}",user.username))
    if batches:
        sale.receipt = {**sale.receipt, "batches": batches}
    return sale


def cancel(db: Session, sale_id: int, reason: str, user: User) -> Sale:
    actor=user.username
    sale = db.get(Sale,sale_id)
    if not sale or sale.void:
        raise Conflict("Venta inexistente o ya anulada.")
    shift=require_open(db,sale.shift_id)
    shift.version+=1
    debt=sale.receipt["payments"].get("Fiado")
    if debt:
        change_balance(db,shift,user,sale.receipt["order"]["customer_id"],-debt,"Anulación",sale=sale.id)
    for line in sale.receipt["lines"]:
        if line.get("untracked"):
            continue
        item = product(db,line["id"])
        if item.untracked:
            raise Conflict("Activa el control de stock antes de anular esta venta.")
        if item.unit != line.get("unit","unit"):
            raise Conflict(f"Restablece la unidad de venta original de {item.name} antes de anular.")
        move(db,item,line["quantity"],f"Anulación #{sale.id}",actor)
    for batch_id, amount in sale.receipt.get("batches", []):
        db.get(DatedStock, batch_id).remaining += amount
    sale.void = {"reason":reason, "actor":actor, "created":now()}
    return sale
