"""Actualización atómica de pestañas reservadas para la aplicación móvil."""
import json
from ..commerce.agenda_movil import preparar_panel
from ..db import Session
from .sheets import HojaInvalida

PESTANAS = {"MarketyPanel": 7236801, "Entregas": 7236802}


def escribir(llamar, documento, preferencias, hora, minutos):
    with Session() as db:
        meta, logo, agenda = preparar_panel(db, preferencias, hora, minutos)
    config = [[json.dumps(meta,ensure_ascii=False)]]
    config.extend([logo[i:i+40000]] for i in range(0,len(logo),40000))
    base = "/" + documento
    info = llamar("GET",base+"?fields=sheets(properties(sheetId,title,gridProperties(rowCount)))")
    existentes = {s["properties"]["title"]:s["properties"] for s in info["sheets"]}
    cambios = []
    for titulo, filas in (("MarketyPanel",config),("Entregas",agenda)):
        uid = PESTANAS[titulo]
        actual = existentes.get(titulo)
        if actual is None:
            if any(p["sheetId"]==uid for p in existentes.values()):
                raise HojaInvalida()
            cambios.append({"addSheet":{"properties":{"title":titulo,"sheetId":uid,
                "gridProperties":{"rowCount":max(10,len(filas)),"columnCount":len(filas[0])}}}})
        elif actual["sheetId"]!=uid:
            raise HojaInvalida()
        elif len(filas)>actual["gridProperties"]["rowCount"]:
            cambios.append({"appendDimension":{"sheetId":uid,"dimension":"ROWS",
                "length":len(filas)-actual["gridProperties"]["rowCount"]}})
        # El rango completo limpia los valores que ya no deben publicarse.
        cambios.append({"updateCells":{"range":{"sheetId":uid},"fields":"userEnteredValue",
            "rows":[{"values":[{"userEnteredValue":{
                ("numberValue" if isinstance(v,int) else "stringValue"):v}} for v in fila]} for fila in filas]}})
    llamar("POST",base+":batchUpdate",{"requests":cambios})
