from contextlib import asynccontextmanager
from .movil.servicio import servicio
from .routes import movil
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import SQLAlchemyError

from .db import root
from .routes import recepciones, proveedores, ofertas
from .http import hosts, invalid, local, unavailable
from .routes import acceso, configuracion, inventario, ventas, usuarios, caja, clientes, informes

@asynccontextmanager
async def ciclo(app):
    servicio.iniciar()
    try:
        yield
    finally:
        servicio.detener()


app = FastAPI(lifespan=ciclo,docs_url=None, redoc_url=None, openapi_url=None)
app.middleware("http")(local)
app.add_exception_handler(RequestValidationError, invalid)
app.add_exception_handler(SQLAlchemyError, unavailable)
app.include_router(acceso.router)
app.include_router(movil.router)
app.include_router(ofertas.router)
app.include_router(configuracion.router)
app.include_router(inventario.router)
app.include_router(recepciones.router)
app.include_router(proveedores.router)
app.include_router(ventas.router)
app.include_router(usuarios.router)
app.include_router(caja.router)
app.include_router(clientes.router)
app.include_router(informes.router)

# La interfaz debe quedar después de todas las rutas de la API.
app.mount("/", StaticFiles(directory=root / "frontend" / "dist", html=True, check_dir=False))
