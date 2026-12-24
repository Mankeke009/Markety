from threading import Lock
from time import monotonic
from argon2 import PasswordHasher
from fastapi import HTTPException, Request

hasher = PasswordHasher()
lock = Lock()
sessions: dict[str,tuple[float | None,int,str]] = {}
failures: list[float] = []

def identity(request: Request, db):
    from .db import User, Store
    expires, uid, tab = sessions.get(request.cookies.get("pos", ""), (0,0,""))
    valid = expires is None or expires > monotonic()
    user = db.get(User,uid) if valid and tab == request.headers.get("x-markety-tab","") else None
    if user and user.active:
        return user
    if db.get(Store,1):
        return User(username="Caja local", role="employee", active=True)


def authorize(request: Request, db, *, admin=True, module=None):
    from .db import Store
    user = identity(request, db)
    if not user:
        raise HTTPException(401, "Sesión vencida. Vuelve a ingresar.")
    if admin and user.role != "admin":
        raise HTTPException(403, "Solo el administrador puede realizar esta acción.")
    if module and module not in db.get(Store,1).settings["modules"]:
        raise HTTPException(403,"El módulo está deshabilitado.")
    return user
