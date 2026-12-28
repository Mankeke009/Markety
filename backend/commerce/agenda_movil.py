"""Selección explícita de datos que pueden salir del equipo."""
from sqlalchemy import select
from .modelos import Compromiso, Proveedor, Shift
from ..db import Store


def preparar_panel(db, preferencias, hora, minutos):
    negocio = db.get(Store, 1).settings
    opciones = preferencias.copy()
    if "proveedores" not in negocio["modules"] or not opciones["proveedores"]:
        opciones.update(entregas=False, pagos=False)
    opciones["proveedores"] = opciones["entregas"] or opciones["pagos"]
    turno = db.scalar(select(Shift).order_by(Shift.id.desc()).limit(1))
    datos = dict(opciones=opciones, actualizado=hora, minutos=minutos,
                 nombre=negocio["name"] if opciones["marca"] else "Markety",
                 color=negocio.get("color") if opciones["marca"] else None,
                 oscuro=negocio.get("dark",False) if opciones["marca"] else False,
                 caja=bool(turno and turno.active) if opciones["caja"] else None)
    logo = (negocio.get("logo") or "") if opciones["marca"] else ""
    filas = [["Fecha", "Hora", "Proveedor", "Tipo", "Detalle", "Estado", "Saldo CLP", "Nueva fecha"]]
    if opciones["proveedores"]:
        consulta = select(Compromiso, Proveedor.nombre).join(
            Proveedor, Proveedor.id==Compromiso.proveedor).order_by(Compromiso.fecha, Compromiso.id)
        for tarea, nombre in db.execute(consulta):
            pago = tarea.tipo == "Pago"
            if not opciones["pagos" if pago else "entregas"]:
                continue
            info = tarea.datos
            campos = [info.get("hora",""), nombre, tarea.tipo, "" if pago else info.get("detalle","")]
            for cambio in info.get("historial",[]):
                if cambio["accion"]=="Reprogramar" and cambio["fecha"]!=tarea.fecha:
                    filas.append([cambio["fecha"],*campos,"Reprogramada","",cambio["nueva"]])
            saldo = tarea.saldo if pago and tarea.estado=="Pendiente" else ""
            filas.append([tarea.fecha,*campos,tarea.estado,saldo,""])
    return datos, logo, filas
