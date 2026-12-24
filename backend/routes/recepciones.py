from fastapi import APIRouter, Request
from sqlalchemy import select

from ..commerce.modelos import StockRecord
from ..commerce.recepciones import Record, record
from .transacciones import transaction

router = APIRouter(prefix="/api/supply")


@router.post("")
def save(data: Record, request: Request):
    with transaction(request, "inventario", write=True) as (db, user):
        return {"id": record(db, data, user.username)}


@router.get("")
def history(request: Request, before: int | None = None):
    with transaction(request, "inventario") as (db, _):
        query = select(StockRecord).order_by(StockRecord.id.desc()).limit(50)
        if before:
            query = query.where(StockRecord.id < before)
        return [{**row.data["input"], "lines": row.data["rows"], "id": row.id,
                 "actor": row.actor, "created": row.created} for row in db.scalars(query)]
