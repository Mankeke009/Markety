from fastapi import APIRouter, Request
from sqlalchemy import select
from ..domain import Credentials
from ..db import User
from ..security import hasher
from ..commerce.common import Conflict
from .transactions import transaction

router = APIRouter(prefix="/api/users")


@router.get("")
def users(request: Request):
    with transaction(request,"usuarios") as (db,_):
        return [dict(row) for row in db.execute(select(User.id,User.username,User.role,User.active)).mappings()]


@router.post("")
def employee(data: Credentials, request: Request):
    with transaction(request,"usuarios",write=True) as (db,_):
        name = data.username.lower()
        if db.scalar(select(User.id).where(User.username==name)):
            raise Conflict("Ese usuario ya existe.")
        db.add(User(username=name,role="employee",password_hash=hasher.hash(data.password)))
        return {"ok":True}


@router.post("/{uid}/toggle")
def toggle(uid: int, request: Request):
    with transaction(request,"usuarios",write=True) as (db,_):
        user = db.get(User,uid)
        if not user or user.role != "employee":
            raise Conflict("Selecciona una cuenta de empleado.")
        user.active = not user.active
        return {"active":user.active}
