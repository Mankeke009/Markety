from datetime import datetime
from time import monotonic
from zoneinfo import ZoneInfo
from secrets import token_urlsafe

from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from ..db import Session, Store, User, profile
from ..domain import Login, PasswordChange, Setup
from ..security import authorize, identity, sessions, failures, hasher, lock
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
def login(data: Login, request: Request, response: Response):
    with lock, Session() as db:
        now = monotonic()
        failures[:] = [t for t in failures if t>now-60]
        if len(failures)>=5:
            raise HTTPException(429,"Demasiados intentos. Espera un minuto.")
        user = db.scalar(select(User).filter_by(username=data.username.lower(),active=True)) if data.username else db.get(User,1)
        admin = db.get(User,1)
        if not admin:
            raise HTTPException(409,"Primero registra tu negocio. Actualiza la página.")
        try:
            valid = hasher.verify((user or admin).password_hash,data.password)
        except VerifyMismatchError:
            valid = False
        if not user or not user.active or not valid:
            failures.append(now)
            if not user:
                fields = {"username":"No existe una cuenta activa con este usuario."}
            else:
                fields = {"password":"La contraseña es incorrecta. Revisa mayúsculas y espacios."}
            return JSONResponse({"detail":"No se pudo iniciar sesión.", "fields":fields},401)
        failures.clear()
        sessions.clear()
        token = token_urlsafe(32)
        duration = None if user.role == "admin" else 900
        expires = None if duration is None else now + duration
        sessions[token] = (expires,user.id,request.headers.get("x-markety-tab",""))
        response.set_cookie("pos",token,httponly=True,samesite="strict",max_age=duration)
    return {"ok":True}


@router.post("/logout")
def logout(request: Request,response: Response):
    sessions.pop(request.cookies.get("pos",""),None)
    response.delete_cookie("pos")
    return {"ok":True}


@router.post("/admin/password")
def password(data: PasswordChange, request: Request, response: Response):
    with lock, Session.begin() as db:
        user = authorize(request, db)
        now = monotonic()
        failures[:] = [t for t in failures if t > now-60]
        if len(failures) >= 5:
            raise HTTPException(429, "Demasiados intentos. Espera un minuto.")
        try:
            hasher.verify(user.password_hash, data.current)
        except VerifyMismatchError:
            failures.append(now)
            raise HTTPException(403, "La contraseña actual es incorrecta.")
        user.password_hash = hasher.hash(data.password)
        sessions.clear()
        failures.clear()
        response.delete_cookie("pos")
    return {"ok": True}
