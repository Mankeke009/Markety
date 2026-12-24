from sqlalchemy.orm import Session

from .comun import Conflict, now
from sqlalchemy import select, case
from ..db import Store
from .contratos import StockLimits
from .modelos import Product, Movement, DatedStock


def limits(db: Session) -> StockLimits:
    store = db.get(Store, 1)
    return StockLimits(minimum=store.stock_min, maximum=store.stock_max)


def save_limits(db: Session, values: StockLimits):
    if values.maximum <= values.minimum:
        raise Conflict("El máximo debe ser mayor que el mínimo.")
    store = db.get(Store, 1)
    store.stock_min, store.stock_max = values.minimum, values.maximum


def threshold(value: int):
    # Los productos por kilo registran sus existencias en gramos.
    return case((Product.unit == "kg", value * 1000), else_=value)


def product(db: Session, item_id: int) -> Product:
    item = db.get(Product, item_id)
    if not item:
        raise Conflict("El producto ya no está disponible.")
    return item


def move(db: Session, item: Product, delta: int, reason: str, actor: str):
    if item.untracked:
        raise Conflict("Activa el control de stock en Editar antes de registrar movimientos.")
    if not delta:
        raise Conflict("Ingresa una cantidad distinta de cero.")
    if item.stock + delta < 0:
        unit="g" if item.unit=="kg" else "uds."
        raise Conflict(f"Stock insuficiente para {item.name}. Disponible {item.stock} {unit}.")
    used = []
    if delta < 0:
        needed = -delta
        batches = select(DatedStock).filter_by(product_id=item.id).where(
            DatedStock.remaining > 0).order_by(DatedStock.expires, DatedStock.id)
        for batch in db.scalars(batches):
            amount = min(needed, batch.remaining)
            batch.remaining -= amount
            used.append([batch.id, amount])
            needed -= amount
            if not needed:
                break
    item.stock += delta
    db.add(Movement(product_id=item.id, unit=item.unit, delta=delta, balance=item.stock,
                    reason=reason, actor=actor, created=now()))
    return used


def cambiar_unidad(db, item: Product, data, actor: str):
    unidad = data.unit or item.unit
    sin_control = item.untracked if data.untracked is None else data.untracked
    if sin_control and (unidad != "kg" or data.new_stock):
        raise Conflict("Solo puedes omitir el stock en productos por kilo sin saldo.")
    if unidad == item.unit and sin_control == item.untracked:
        if data.new_stock is not None:
            raise Conflict("La unidad ya cambió. Actualiza el inventario.")
        return
    if data.new_stock is None or data.previous_stock != item.stock:
        raise Conflict("Actualiza el producto e indica el stock en la nueva unidad.")
    if db.scalar(select(DatedStock.id).filter_by(product_id=item.id).where(DatedStock.remaining > 0)):
        raise Conflict("Hay lotes con stock. Regulariza las existencias de esos lotes antes de cambiar la unidad.")
    if item.stock:
        move(db, item, -item.stock, "Cambio de unidad · salida", actor)
    item.unit = unidad
    item.untracked = sin_control
    if data.new_stock:
        move(db, item, data.new_stock, "Cambio de unidad · entrada", actor)
