from ..movil.servicio import servicio
from fastapi import APIRouter, Request
from sqlalchemy import select

from ..commerce.comun import Conflict
from ..commerce.comun import now
from ..commerce.contratos_caja import Opening, Closing, Check, Correction, Movement
from ..commerce.modelos import Shift, CashEvent
from ..commerce.caja import latest, event, summary, today, check, status, with_times
from .transacciones import transaction

router = APIRouter(prefix="/api")


@router.get("/register")
def current(request:Request,detail:bool=False):
    with transaction(request,None,admin=False) as (db,user):
        return status(db,user,detail)


@router.post("/register/open")
def open_day(data:Opening,request:Request):
    with transaction(request,None,admin=False,write=True) as (db,user):
        last=latest(db)
        if (last and last.active) or (last.id if last else None)!=data.previous:
            raise Conflict("La jornada cambió. Actualiza la página.")
        shift=Shift(opened=now(),actor=user.username,opening=data.opening,
                    day=today().isoformat(),version=1,active=True)
        db.add(shift)
        db.flush()
        event(db,shift,user,"Apertura",{"opening":data.opening})
        return status(db,user)


@router.post("/register/close")
def close_day(data:Closing,request:Request):
    with transaction(request,None,admin=False,write=True) as (db,user):
        shift=check(db,data)
        if data.reserve is not None and data.reserve>data.counted:
            raise Conflict("El fondo para mañana supera el efectivo contado.")
        report=summary(db,[shift.id],shift.opening,breakdown=True)
        difference=None if report["expected"] is None else data.counted-report["expected"]
        shift.active=False
        event(db,shift,user,"Cierre",dict(report=report,opening=shift.opening,counted=data.counted,reserve=data.reserve,
              difference=difference,notes=data.notes))
        resultado = status(db,user,True)
    servicio.cierre()
    return resultado


@router.post("/register/reopen")
def reopen(data:Check,request:Request):
    with transaction(request,None,write=True) as (db,user):
        shift=latest(db)
        if not shift or shift.active or shift.id!=data.shift_id or shift.version!=data.version:
            raise Conflict("Solo puedes reabrir la última jornada cerrada.")
        shift.active=True
        shift.version+=1
        event(db,shift,user,"Reapertura",{})
        return status(db,user)


@router.post("/register/move")
def movement(data:Movement,request:Request):
    with transaction(request,None,write=True) as (db,user):
        shift=check(db,data)
        event(db,shift,user,data.kind,{"amount":data.amount,"reason":data.reason})
        return status(db,user,True)


@router.post("/register/correct")
def correct(data:Correction,request:Request):
    with transaction(request,None,write=True) as (db,user):
        shift=check(db,data)
        event(db,shift,user,"Corrección de fondo",dict(previous=shift.opening,
              opening=data.opening,reason=data.reason))
        shift.opening=data.opening
        return status(db,user,True)


@router.get("/register/history")
def history(request:Request):
    with transaction(request,None) as (db,_):
        rows = []
        for e in db.scalars(select(CashEvent).order_by(CashEvent.id.desc()).limit(200)):
            row = dict(id=e.id,shift=e.shift_id,kind=e.kind,actor=e.actor,created=e.created,**e.data)
            if row.get("report"):
                row["report"] = with_times(row["report"])
            rows.append(row)
        return rows
