"""Reglas de la agenda. Registrar una previsión nunca modifica caja ni stock."""
from datetime import timedelta
from typing import Literal
from uuid import uuid4
from pydantic import Field
from .comun import now, Conflict
from .contratos import Input
from .contratos_caja import Check
from .modelos import Proveedor, Compromiso
from .caja import event, check
from .recepciones import parse_day, Record, record


class Ficha(Input):
    nombre: str = Field(min_length=1,max_length=100)
    telefono: str = Field(default="",max_length=30)
    rut: str = Field(default="",max_length=15)
    contacto: str = Field(default="",max_length=100)
    direccion: str = Field(default="",max_length=150)
    notas: str = Field(default="",max_length=400)


class Plan(Input):
    proveedor: int = Field(gt=0,le=2147483647)
    tipo: Literal["Entrega","Pago"]
    fecha: str
    hora: str = Field(default="",pattern=r"^$|^([01]\d|2[0-3]):[0-5]\d$")
    detalle: str = Field(default="",max_length=300)
    monto: int = Field(default=0,ge=0,le=999999999999)
    intervalo: int = Field(default=0,ge=0,le=365)


class Accion(Input):
    version: int = Field(ge=1)
    accion: Literal["Recibida","Incompleta","No llegó","Reprogramar","Cancelar","Abonar"]
    fecha: str = ""
    monto: int = Field(default=0,ge=0,le=999999999999)
    medio: Literal["Efectivo","Transferencia","Tarjeta"] = "Efectivo"
    caja: bool = False
    shift_id: int | None = None
    version_caja: int | None = None
    recepcion: Record | None = None


def buscar(db, modelo, uid):
    if not 0 < uid <= 2147483647:
        raise Conflict("Identificador no válido.")
    fila = db.get(modelo, uid)
    if not fila:
        raise Conflict("Registro inexistente.")
    return fila


def programar(db, plan, actor):
    buscar(db, Proveedor, plan.proveedor)
    validar_fecha(plan.fecha, plan.intervalo)
    if plan.tipo == "Pago" and not plan.monto:
        raise Conflict("Ingresa el monto a pagar.")
    datos = plan.model_dump(exclude={"proveedor","tipo","fecha"})
    datos["historial"] = [dict(accion="Programado",fecha=plan.fecha,actor=actor,instante=now())]
    fila = Compromiso(proveedor=plan.proveedor,tipo=plan.tipo,fecha=plan.fecha,datos=datos,
                      saldo=plan.monto if plan.tipo=="Pago" else 0,estado="Pendiente",version=1)
    db.add(fila)
    db.flush()
    return fila.id


def validar_fecha(fecha, intervalo):
    dia = parse_day(fecha)
    if intervalo and dia.year == 9999:
        raise Conflict("La fecha no permite programar otra repetición.")
    return dia


def resolver(db, fila, data, usuario):
    if fila.version != data.version or fila.estado != "Pendiente":
        raise Conflict("El registro cambió. Actualiza la agenda.")
    accion = data.accion
    detalle = dict(actor=usuario.username,instante=now(),fecha=fila.fecha)
    if data.recepcion and (fila.tipo!="Entrega" or accion!="Recibida"):
        raise Conflict("Selecciona una entrega pendiente.")
    if accion=="Reprogramar":
        fila.fecha = validar_fecha(data.fecha, fila.datos["intervalo"]).isoformat()
        detalle["nueva"] = fila.fecha
    elif accion=="Cancelar":
        fila.estado = "Cancelado"
    elif fila.tipo=="Pago":
        if accion!="Abonar" or not 0 < data.monto <= fila.saldo:
            raise Conflict("El abono debe ser positivo y no superar el saldo.")
        if data.caja:
            if data.medio!="Efectivo":
                raise Conflict("Solo el efectivo se descuenta de caja.")

            if not data.shift_id or not data.version_caja:
                raise Conflict("Abre la caja antes de registrar el retiro.")
            turno = check(db, Check(shift_id=data.shift_id,version=data.version_caja))
            nombre = buscar(db,Proveedor,fila.proveedor).nombre
            event(db,turno,usuario,"Retiro",dict(amount=data.monto,reason=f"Proveedor {nombre} · Pago #{fila.id}"))
        fila.saldo -= data.monto
        detalle.update(monto=data.monto,medio=data.medio,caja=data.caja,saldo=fila.saldo)
        if not fila.saldo:
            fila.estado = "Pagado"
    else:
        if accion=="Abonar":
            raise Conflict("Registra el pago en la pestaña Pagos.")
        if data.recepcion:
            entrada = data.recepcion
            if entrada.kind!="Recepción":
                raise Conflict("Se requiere una recepción de inventario.")
            entrada.supplier = buscar(db,Proveedor,fila.proveedor).nombre
            entrada.token = str(uuid4())
            detalle["recepcion"] = record(db,entrada,usuario.username)
            if not any(l.quantity for l in entrada.lines):
                accion = "No llegó"
            elif any(l.quantity<l.ordered for l in entrada.lines):
                accion = "Incompleta"
        fila.estado = accion
    fila.version += 1
    detalle["accion"] = accion
    datos = fila.datos
    fila.datos = {**datos,"historial":[*datos["historial"],detalle]}
    if datos["intervalo"] and fila.estado not in ("Pendiente","Cancelado"):
        siguiente = parse_day(fila.fecha)+timedelta(days=datos["intervalo"])
        if siguiente.year < 9999:
            programar(db,Plan(proveedor=fila.proveedor,tipo=fila.tipo,fecha=siguiente.isoformat(),
                              **{k:v for k,v in datos.items() if k!="historial"}),usuario.username)
