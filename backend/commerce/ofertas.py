"""Ofertas vigentes y distribución exacta del ahorro en pesos."""
from datetime import date
from typing import Literal
from pydantic import Field
from sqlalchemy import select
from .contratos import Input, Line
from .modelos import Oferta
from .inventario import product
from .caja import today
from .comun import Conflict


class Plan(Input):
    nombre: str = Field(min_length=2, max_length=80)
    tipo: Literal["precio", "porcentaje", "cantidad"]
    productos: list[int] = Field(min_length=1, max_length=200)
    valor: int = Field(ge=1, le=999999999)
    cantidad: int = Field(default=2, ge=2, le=100)
    repetir: bool = True
    desde: str = ""
    hasta: str = ""
    activa: bool = True
    version: int = 0


class Carrito(Input):
    lines: list[Line] = Field(max_length=100)


def estado(p, hoy):
    if not p["activa"]:
        return "Desactivada"
    if p["desde"] > hoy:
        return "Programada"
    if p["hasta"] and p["hasta"] < hoy:
        return "Finalizada"
    return "Activa"


def precio(p, base):
    if p["tipo"] == "porcentaje":
        return max(1, (base * (100-p["valor"]) + 50)//100)
    return p["valor"]


def validar(db, plan, uid, admin):
    p = plan.model_dump(exclude={"version"})
    ids = plan.productos
    if len(set(ids)) != len(ids) or any(not 0 < i <= 2147483647 for i in ids):
        raise Conflict("Revisa los productos seleccionados.")
    for dia in (plan.desde, plan.hasta):
        try:
            if dia and date.fromisoformat(dia).isoformat() != dia:
                raise ValueError()
        except ValueError:
            raise Conflict("Revisa las fechas de la oferta.")
    if plan.hasta and plan.hasta < plan.desde:
        raise Conflict("La fecha de término es anterior al inicio.")
    if not plan.activa:
        return p
    items = [product(db,i) for i in ids]
    grupo = plan.tipo == "cantidad"
    if plan.tipo == "porcentaje" and plan.valor >= 100:
        raise Conflict("El descuento debe ser de 1 a 99 %.")
    if grupo:
        if any(i.unit != "unit" for i in items):
            raise Conflict("Las promociones por cantidad requieren productos por unidad.")
        if not plan.repetir and len(ids) < plan.cantidad:
            raise Conflict("Selecciona más productos distintos o permite repetir.")
        for otra in db.scalars(select(Oferta)):
            q = otra.datos
            if otra.id == uid or not q["activa"] or q["tipo"] != "cantidad":
                continue
            if (p["hasta"] or "9999-12-31") >= q["desde"] and (q["hasta"] or "9999-12-31") >= p["desde"] and set(ids).intersection(q["productos"]):
                raise Conflict("Hay otra promoción por cantidad con estos productos y fechas. Revisa "+q["nombre"]+".")
    for item in items:
        n = plan.cantidad if grupo else 1
        valor = precio(p, item.price)
        if valor >= item.price*n:
            raise Conflict("La oferta debe rebajar el precio habitual de "+item.name+".")
        if not admin and (item.cost is None or valor < item.cost*n):
            raise Conflict("Esta oferta requiere autorización. Activa el modo administrador y revisa los costos.")
    return p


def revisar_cambio(db, item, costo, nuevo_precio):
    """Impide convertir una promoción rentable en una pérdida sin revisión."""
    if (costo, nuevo_precio) == (item.cost, item.price):
        return
    hoy = today().isoformat()
    for oferta in db.scalars(select(Oferta)):
        p = oferta.datos
        if item.id not in p["productos"] or estado(p,hoy) not in ("Activa","Programada"):
            continue
        n = p["cantidad"] if p["tipo"] == "cantidad" else 1
        antes = precio(p, item.price) - n*(item.cost or 0)
        despues = precio(p, nuevo_precio) - n*(costo or 0)
        if (costo is None and item.cost is not None) or (despues < 0 and despues < antes):
            raise Conflict("Revisa y desactiva la oferta «"+p["nombre"]+"» antes de cambiar el costo o precio.")


def vigentes(db):
    hoy = today().isoformat()
    return [o.datos for o in db.scalars(select(Oferta).order_by(Oferta.id))
            if estado(o.datos,hoy) == "Activa"]


def paquetes(filas, p):
    # Para k paquetes distintos, cada referencia aporta como máximo k unidades.
    orden = sorted(filas, key=lambda f: (-f["precio"], f["id"]))
    def evaluar(k):
        faltan = k*p["cantidad"]
        usados = []
        ahorro = -k*p["valor"]
        for f in orden:
            n = min(faltan, f["quantity"], faltan if p["repetir"] else k)
            if n:
                usados.append((f,n))
                ahorro += n*f["precio"]
                faltan -= n
        return (float("-inf") if faltan else ahorro), usados

    # El ahorro máximo para k grupos es cóncavo hasta el límite factible.
    a, b = 0, sum(f["quantity"] for f in orden)//p["cantidad"]
    while a < b:
        k = (a+b+1)//2
        if evaluar(k)[0] > evaluar(k-1)[0]:
            a = k
        else:
            b = k-1
    ahorro, usados = evaluar(a)
    if ahorro <= 0:
        return
    # Repartir proporcionalmente, manteniendo importes enteros por categoría.
    base = ahorro + a*p["valor"]
    acumulado = asignado = 0
    for f,n in usados:
        acumulado += n*f["precio"]
        objetivo = (acumulado*ahorro + base//2)//base
        f["importe"] -= objetivo-asignado
        asignado = objetivo
        if n == f["quantity"]:
            f["ofertas"].clear()
        f["ofertas"].append(p["nombre"])


def cotizar(db, lineas):
    planes = vigentes(db)
    filas = {}
    for l in lineas:
        opciones = [p for p in planes if p["tipo"] != "cantidad" and l.id in p["productos"]]
        mejor = min(opciones,key=lambda p:precio(p,l.price),default=None)
        unitario = min(l.price, precio(mejor,l.price)) if mejor else l.price
        def importe(precio_unitario):
            bruto = precio_unitario*l.quantity
            return max(1,(bruto+500)//1000) if l.unit == "kg" else bruto
        filas[l.id] = dict(id=l.id,quantity=l.quantity,unit=l.unit,precio=unitario,
            normal=importe(l.price),importe=importe(unitario),
            ofertas=[mejor["nombre"]] if mejor and importe(unitario)<importe(l.price) else [])
    for p in planes:
        if p["tipo"] == "cantidad":
            paquetes([f for i,f in filas.items() if i in p["productos"] and f["unit"]=="unit"],p)
    return dict(ahorro=sum(f["normal"]-f["importe"] for f in filas.values()),filas=filas)
