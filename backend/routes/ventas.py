from fastapi import APIRouter, Request
from sqlalchemy import select
from ..commerce.contratos import Order, Reason
from ..commerce.ventas import checkout, cancel
from ..commerce.modelos import Sale
from .transacciones import transaction

router = APIRouter(prefix="/api/sales")


def result(sale: Sale):
    return dict(id=sale.id, created=sale.created, cashier=sale.cashier, void=sale.void, **sale.receipt)


@router.post("")
def sell(order: Order, request: Request):
    with transaction(request,"ventas",admin=False,write=True) as (db,user):
        return result(checkout(db,order,user))


@router.get("")
def history(request: Request):
    with transaction(request,"ventas",admin=False) as (db,user):
        query = select(Sale).order_by(Sale.id.desc()).limit(50)
        if user.role != "admin":
            query = query.where(Sale.cashier==user.username)
        return [result(sale) for sale in db.scalars(query)]


@router.post("/{uid}/void")
def void(uid: int, data: Reason, request: Request):
    with transaction(request,"ventas",write=True) as (db,user):
        return result(cancel(db,uid,data.reason,user))
