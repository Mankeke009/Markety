from datetime import date, timedelta

from fastapi import APIRouter, Request
from sqlalchemy import select

from ..commerce.comun import Conflict
from ..commerce.inventario import limits, threshold
from ..commerce.modelos import Shift, Customer, Product
from ..commerce.caja import today, summary
from .transacciones import transaction

router = APIRouter(prefix="/api")


@router.get("/reports")
def report(request:Request,start:date|None=None,end:date|None=None):
    with transaction(request,"informes") as (db,_):
        day=today()
        start=start or day-timedelta(days=day.weekday())
        end=end or day
        if end<start:
            raise Conflict("Revisa el intervalo de fechas.")
        ids=list(db.scalars(select(Shift.id).where(Shift.day.between(start.isoformat(),end.isoformat()))))
        low=[dict(name=p.name,stock=p.stock,unit=p.unit) for p in db.scalars(
            select(Product).where(Product.untracked.is_(False),Product.stock<=threshold(limits(db).minimum)).order_by(Product.stock))]
        return dict(start=start,end=end,report=summary(db,ids),low=low,
                    outstanding=sum(db.scalars(select(Customer.balance))))
