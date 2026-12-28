from typing import Literal
from pydantic import Field
from fastapi import APIRouter, Request, HTTPException
from ..commerce.contratos import Input
from ..movil.servicio import servicio
from .transacciones import transaction

router = APIRouter(prefix="/api/movil")


class Cambio(Input):
    accion: Literal["vincular","activar","pausar","enviar","desvincular"]
    minutos: Literal[15,30,60,120] = 60


@router.get("")
def estado(request: Request):
    with transaction(request,None):
        return servicio.estado()


@router.post("")
def modificar(data: Cambio, request: Request):
    with transaction(request,None):
        try:
            servicio.solicitar(data.accion,data.minutos)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(503,"No se pudo actualizar la configuración local de Google.") from None
        return servicio.estado()


class Visibilidad(Input):
    ventas: bool = True
    ganancia: bool = True
    productos: bool = True
    caja: bool = True
    marca: bool = False
    proveedores: bool = False
    entregas: bool = False
    pagos: bool = False


class Panel(Input):
    opciones: Visibilidad
    enlace: str = Field(default="",max_length=300,
        pattern=r"^(https://script\.google\.com/macros/s/[A-Za-z0-9_-]{15,220}/exec)?$")


@router.post("/panel")
def configurar_panel(data: Panel, request: Request):
    with transaction(request,None):
        if not any((data.opciones.ventas,data.opciones.ganancia,data.opciones.productos,data.opciones.caja)):
            raise HTTPException(422,"Selecciona al menos un dato para el resumen.")
        try:
            servicio.configurar_panel(data.opciones.model_dump(),data.enlace)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(503,"No se pudo guardar el panel móvil.") from None
        return servicio.estado()
