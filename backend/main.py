from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import SQLAlchemyError

from .db import root
from .http import hosts, invalid, local, unavailable
from .routes import auth, business, inventory, sales, users, register, customers, reports

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.middleware("http")(local)
app.add_exception_handler(RequestValidationError, invalid)
app.add_exception_handler(SQLAlchemyError, unavailable)
app.include_router(auth.router)
app.include_router(business.router)
app.include_router(inventory.router)
app.include_router(sales.router)
app.include_router(users.router)
app.include_router(register.router)
app.include_router(customers.router)
app.include_router(reports.router)

# La interfaz debe quedar después de todas las rutas de la API.
app.mount("/", StaticFiles(directory=root / "frontend" / "dist", html=True, check_dir=False))
