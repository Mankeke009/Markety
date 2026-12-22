from datetime import datetime
from time import monotonic
from zoneinfo import ZoneInfo
from secrets import token_urlsafe

from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from ..db import Session, Store, User, profile
from ..domain import Credentials, Setup
from ..security import identity, sessions, failures, hasher, lock
from sqlalchemy import select

router = APIRouter(prefix="/api")

@router.get("/state")
def state(request: Request):
    with Session() as db:
        store = db.get(Store,1)
        if not store:
            return {"setup":True}
        user = identity(request, db)
        if not user:
            return {"setup":False}
        return {"business":store.settings, "username":user.username,"role":user.role,"demo":profile=="demo_minimarket",
                "date":datetime.now(ZoneInfo("America/Santiago")).date()}


@router.post("/setup")
def setup(data: Setup):
    with lock:
        try:
            with Session.begin() as db:
                if db.get(Store,1):
                    raise HTTPException(409,"El negocio ya está registrado.")
                db.add(Store(id=1,settings=data.business.model_dump(mode="json")))
                db.add(User(id=1,username=data.username.lower(),role="admin",password_hash=hasher.hash(data.password)))
        except IntegrityError:
            raise HTTPException(409,"El negocio ya está registrado.")
    return {"ok":True}


@router.post("/login")
def login(data: Credentials, response: Response):
    with lock, Session() as db:
        now = monotonic()
        failures[:] = [t for t in failures if t>now-60]
        if len(failures)>=5:
            raise HTTPException(429,"Demasiados intentos. Espera un minuto.")
        user = db.scalar(select(User).filter_by(username=data.username.lower(),active=True))
        admin = db.get(User,1)
        if not admin:
            raise HTTPException(409,"Primero registra tu negocio. Actualiza la página.")
        try:
            valid = hasher.verify((user or admin).password_hash,data.password)
        except VerifyMismatchError:
            valid = False
        if not user or not valid:
            failures.append(now)
            if not user:
                fields = {"username":"No existe una cuenta activa con este usuario."}
            else:
                fields = {"password":"La contraseña es incorrecta. Revisa mayúsculas y espacios."}
            return JSONResponse({"detail":"No se pudo iniciar sesión.", "fields":fields},401)
        failures.clear()
        sessions.clear()
        token = token_urlsafe(32)
        sessions[token] = (now+28800,user.id)
        response.set_cookie("pos",token,httponly=True,samesite="strict",max_age=28800)
    return {"ok":True}


@router.post("/logout")
def logout(request: Request,response: Response):
    sessions.pop(request.cookies.get("pos",""),None)
    response.delete_cookie("pos")
    return {"ok":True}
