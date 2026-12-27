from fastapi import APIRouter, Request
from sqlalchemy import select
from ..commerce.caja import today
from ..commerce.comun import Conflict
from ..commerce.modelos import Oferta
from ..commerce.ofertas import Carrito, Plan, cotizar, estado, validar
from ..domain import Objetivo
from ..db import Store
from .transacciones import transaction

router = APIRouter(prefix="/api")


@router.get("/precios")
def objetivo(request: Request):
    with transaction(request,None) as (db,_):
        return db.get(Store,1).pricing or Objetivo().model_dump()


@router.post("/precios")
def configurar(data: Objetivo, request: Request):
    with transaction(request,None,write=True) as (db,_):
        db.get(Store,1).pricing = data.model_dump()
        return data


@router.get("/ofertas")
def listar(request: Request):
    with transaction(request,"inventario",admin=False) as (db,_):
        hoy = today().isoformat()
        return [dict(id=o.id,version=o.version,estado=estado(o.datos,hoy),**o.datos)
                for o in db.scalars(select(Oferta).order_by(Oferta.id.desc()))]


@router.post("/ofertas")
@router.post("/ofertas/{uid}")
def guardar(data: Plan, request: Request, uid: int | None = None):
    with transaction(request,"inventario",admin=False,write=True) as (db,user):
        oferta = db.get(Oferta,uid) if uid is not None else Oferta(version=0)
        if not oferta or oferta.version != data.version:
            raise Conflict("La oferta cambió. Actualiza el listado.")
        oferta.datos = validar(db,data,uid,user.role=="admin")
        oferta.autor = user.username
        oferta.version += 1
        db.add(oferta)
        db.flush()
        return {"id":oferta.id}


@router.post("/cotizar")
def calcular(data: Carrito, request: Request):
    with transaction(request,"ventas",admin=False) as (db,_):
        return cotizar(db,data.lines)
