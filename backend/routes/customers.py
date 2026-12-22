from fastapi import APIRouter, Request
from sqlalchemy import select

from ..commerce.common import Conflict
from ..commerce.cash_contracts import Client, Collection
from ..commerce.models import Customer, CashEvent
from ..commerce.register import check, change_balance, status
from .transactions import transaction

router = APIRouter(prefix="/api")


@router.get("/customers")
def customers(request:Request):
    with transaction(request,"ventas",admin=False) as (db,_):
        return [dict(id=c.id,name=c.name,phone=c.phone,ceiling=c.ceiling,balance=c.balance,
                     enabled=c.enabled,due=c.due) for c in db.scalars(select(Customer).order_by(Customer.name))]


@router.post("/customers")
def add_client(data:Client,request:Request):
    with transaction(request,"ventas",write=True) as (db,_):
        db.add(Customer(**data.model_dump(),balance=0,enabled=True))
        return {"ok":True}


@router.post("/customers/{uid}/toggle")
def toggle(uid:int,request:Request):
    with transaction(request,"ventas",write=True) as (db,_):
        client=db.get(Customer,uid)
        if not client:
            raise Conflict("Cliente inexistente.")
        client.enabled=not client.enabled
        return {"ok":True}


@router.post("/customers/{uid}/collect")
def collect(uid:int,data:Collection,request:Request):
    with transaction(request,"ventas",admin=False,write=True) as (db,user):
        shift=check(db,data)
        change_balance(db,shift,user,uid,-data.amount,"Abono",method=data.method)
        return status(db,user)


@router.get("/customers/{uid}/history")
def account(uid:int,request:Request):
    with transaction(request,"ventas",admin=False) as (db,_):
        return [dict(id=e.id,kind=e.kind,created=e.created,actor=e.actor,**e.data)
                for e in db.scalars(select(CashEvent).filter_by(customer_id=uid).order_by(CashEvent.id.desc()))]
