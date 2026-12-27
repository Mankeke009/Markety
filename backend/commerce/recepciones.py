from .ofertas import revisar_cambio
from datetime import date
from typing import Literal
from pydantic import Field
from sqlalchemy import select

from .comun import Conflict, now
from .contratos import Input
from .inventario import move, product
from .modelos import StockRecord, DatedStock
from .caja import today
from .ventas import line_amount


class SupplyLine(Input):
    id: int = Field(gt=0, le=2147483647)
    unit: Literal["unit", "kg"]
    ordered: int = Field(default=0, ge=0, le=9999999)
    quantity: int = Field(ge=0, le=9999999)
    cost: int | None = Field(default=None, ge=0, le=999999999)
    expires: str = ""


class Record(Input):
    token: str = Field(pattern=r"^[a-f0-9-]{36}$")
    kind: Literal["Recepción", "Merma"]
    day: str
    supplier: str = Field(default="", max_length=100)
    document: str = Field(default="", max_length=60)
    notes: str = Field(default="", max_length=300)
    reason: Literal["", "Vencimiento", "Daño", "Sobrante", "Consumo interno", "Otra"] = ""
    lines: list[SupplyLine] = Field(min_length=1, max_length=100)


def parse_day(value):
    try:
        day = date.fromisoformat(value)
        if day.isoformat() == value:
            return day
    except ValueError:
        pass
    raise Conflict("Revisa la fecha ingresada.")


def record(db, data: Record, actor: str):
    old = db.scalar(select(StockRecord).filter_by(token=data.token))
    payload = data.model_dump(exclude={"token"})
    if old:
        if old.actor != actor or old.data["input"] != payload:
            raise Conflict("La operación ya está registrada con otros datos.")
        return old.id
    receiving = data.kind == "Recepción"
    day = parse_day(data.day)
    if day > today():
        raise Conflict("La fecha no puede estar en el futuro.")
    if receiving and not data.supplier:
        raise Conflict("Indica el proveedor.")
    if not receiving and not data.reason:
        raise Conflict("Indica el motivo de la merma.")
    if len({line.id for line in data.lines}) != len(data.lines):
        raise Conflict("Agrupa cada producto en una sola línea.")
    rows = []
    for line in data.lines:
        item = product(db, line.id)
        n = line.quantity
        if item.unit != line.unit:
            raise Conflict("Revisa la unidad de venta.")
        if receiving:
            if not line.ordered or n > line.ordered:
                raise Conflict("Revisa las cantidades solicitadas y recibidas.")
            if not n and line.expires:
                raise Conflict("No se puede asignar vencimiento a una entrega ausente.")
            if line.expires and parse_day(line.expires) < day:
                raise Conflict("El vencimiento es anterior a la recepción.")
            if n:
                move(db, item, n, "Recepción · " + data.supplier, actor)
                if line.cost is not None:
                    revisar_cambio(db,item,line.cost,item.price)
                    item.cost = line.cost
                if line.expires:
                    db.add(DatedStock(product_id=item.id, expires=line.expires, remaining=n))
        else:
            if not n or line.ordered or line.expires or line.cost is not None:
                raise Conflict("Revisa la cantidad de la merma.")
            move(db, item, -n, "Merma · " + data.reason, actor)
        amount = 0 if not n else (None if item.cost is None else line_amount(item.cost,n,item.unit))
        rows.append(dict(**line.model_dump(), name=item.name, amount=amount))
    entry = StockRecord(token=data.token, actor=actor, created=now(),
                        data=dict(input=payload, rows=rows))
    db.add(entry)
    db.flush()
    return entry.id
