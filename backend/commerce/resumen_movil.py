"""Proyección comercial de solo lectura. No exportar comprobantes ni clientes."""
from collections import defaultdict
from sqlalchemy import select
from .modelos import Shift, Sale
from .caja import summary

COLUMNAS = ["Jornada", "Ventas CLP", "Ganancia estimada CLP", "Transacciones",
            "Ventas sin costo", "Caja", "Actualizado en Chile"]
for clase, unidad in (("Unidades","uds."), ("Peso","kg"), ("Ingresos","CLP")):
    for pos in range(1,4):
        COLUMNAS.extend([f"{clase} #{pos}", unidad])


def jornadas(db):
    grupos = defaultdict(list)
    for turno in db.scalars(select(Shift).order_by(Shift.id)):
        grupos[turno.day].append([turno.id, turno.version, turno.active])
    return dict(sorted(grupos.items()))


def ranking(ventas):
    grupos = [defaultdict(int) for _ in range(3)]
    nombres = {}
    for ticket in ventas:
        base = anterior = 0
        for item in ticket["lines"]:
            clave = item.get("id",item["name"])
            nombres[clave] = item["name"]
            grupos[int(item.get("unit")=="kg")][clave] += item["quantity"]
            base += item["amount"] if "amount" in item else item["price"]*item["quantity"]
            neto = (base*ticket["total"] + ticket["subtotal"]//2)//ticket["subtotal"]
            grupos[2][clave] += neto-anterior
            anterior = neto
    valores = []
    for indice, grupo in enumerate(grupos):
        orden = sorted(grupo, key=lambda k:(-grupo[k],nombres[k].casefold(),str(k)))[:3]
        for clave in orden:
            n = grupo[clave]
            valores.extend([nombres[clave], n/1000 if indice==1 else n])
        valores.extend(["",""]*(3-len(orden)))
    return valores


def fila(db, dia, turnos, hora):
    ids = [t[0] for t in turnos]
    r = summary(db, ids)
    ventas = db.scalars(select(Sale).where(Sale.shift_id.in_(ids)).order_by(Sale.id))
    estado = "Abierta" if any(t[2] for t in turnos) else "Cerrada"
    return [dia,r["total"],r["profit"] if r["profit"] is not None else "",
            r["count"],r["missing"],estado,hora,
            *ranking(v.receipt for v in ventas if not v.void)]
