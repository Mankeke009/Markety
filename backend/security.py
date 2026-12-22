from threading import Lock
from time import monotonic
from argon2 import PasswordHasher
from fastapi import HTTPException, Request

hasher = PasswordHasher()
lock = Lock()
sessions: dict[str,tuple[float,int]] = {}
failures: list[float] = []

def identity(request: Request, db):
    from .db import User
    expires, uid = sessions.get(request.cookies.get("pos", ""), (0,0))
    user = db.get(User,uid) if expires > monotonic() else None
    return user if user and user.active else None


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
