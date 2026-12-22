from contextlib import contextmanager
from fastapi import HTTPException
from sqlalchemy import text
from ..db import Session
from ..security import authorize
from ..commerce.common import Conflict


@contextmanager
def transaction(request, module, *, admin=True, write=False):
    try:
        with Session.begin() as db:
            if write:
                # Reserva la escritura antes de consultar stock, precios o duplicados.
                db.execute(text("BEGIN IMMEDIATE"))
            yield db, authorize(request,db,admin=admin,module=module)
    except Conflict as error:
        raise HTTPException(409,str(error)) from error
