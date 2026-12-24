from fastapi import APIRouter, Request
from sqlalchemy import select
from ..commerce.modelos import Proveedor, Compromiso
from ..commerce.proveedores import Ficha, Plan, Accion, buscar, programar, resolver
from ..commerce.caja import today
from ..security import authorize
from .transacciones import transaction

router = APIRouter(prefix="/api/proveedores")


@router.get("/entregas")
def entregas(request: Request):
    with transaction(request, "proveedores", admin=False) as (db, _):
        consulta = (
            select(Compromiso, Proveedor.nombre)
            .join(Proveedor, Proveedor.id == Compromiso.proveedor)
            .where(Compromiso.tipo == "Entrega", Compromiso.estado == "Pendiente")
            .order_by(Compromiso.fecha, Compromiso.id)
        )
        filas = [
            dict(id=t.id, proveedor=nombre, fecha=t.fecha,
                 hora=t.datos.get("hora", ""), detalle=t.datos.get("detalle", ""))
            for t, nombre in db.execute(consulta)
        ]
        filas.sort(key=lambda t: (t["fecha"], t["hora"] or "24:00"))
        return dict(hoy=today().isoformat(), entregas=filas)


@router.get("")
def agenda(request: Request):
    with transaction(request,"proveedores") as (db,_):
        fichas = db.scalars(select(Proveedor).order_by(Proveedor.nombre))
        tareas = db.scalars(select(Compromiso).order_by(Compromiso.fecha,Compromiso.id))
        return dict(hoy=today().isoformat(),
            proveedores=[dict(id=p.id,nombre=p.nombre,**p.contacto) for p in fichas],
            agenda=[dict(id=t.id,proveedor=t.proveedor,tipo=t.tipo,fecha=t.fecha,
                         saldo=t.saldo,estado=t.estado,version=t.version,**t.datos) for t in tareas])


@router.post("")
@router.post("/ficha/{uid}")
def guardar(data: Ficha, request: Request, uid: int | None = None):
    with transaction(request,"proveedores",write=True) as (db,_):
        ficha = buscar(db,Proveedor,uid) if uid is not None else Proveedor()
        ficha.nombre = data.nombre
        ficha.contacto = data.model_dump(exclude={"nombre"})
        db.add(ficha)
        db.flush()
        return {"id":ficha.id}


@router.post("/agenda")
def crear(data: Plan, request: Request):
    with transaction(request,"proveedores",write=True) as (db,user):
        return {"id":programar(db,data,user.username)}


@router.post("/agenda/{uid}")
def cambiar(uid: int, data: Accion, request: Request):
    with transaction(request,"proveedores",write=True) as (db,user):
        if data.recepcion:
            authorize(request,db,module="inventario")
        if data.caja:
            authorize(request,db,module="caja")
        fila = buscar(db,Compromiso,uid)
        resolver(db,fila,data,user)
        return {"estado":fila.estado}
