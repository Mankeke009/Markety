"""Transporte de Google Sheets. No se registran URLs de autorización ni respuestas."""
import logging
from datetime import datetime
from zoneinfo import ZoneInfo
from sqlalchemy import text
from ..commerce.resumen_movil import COLUMNAS, fila, jornadas
from ..db import Session
from .seguro import CLIENTE, leer

BASE = "https://sheets.googleapis.com/v4/spreadsheets"
PERMISO = "https://www.googleapis.com/auth/drive.file"


class VinculacionCaducada(Exception):
    pass


class HojaInvalida(Exception):
    pass


def autorizar():
    from google_auth_oauthlib.flow import InstalledAppFlow
    logging.getLogger("google_auth_oauthlib.flow").disabled = True
    flujo = InstalledAppFlow.from_client_config(leer(CLIENTE), [PERMISO],
                                                 autogenerate_code_verifier=True)
    cred = flujo.run_local_server(
        host="127.0.0.1", port=0, authorization_prompt_message=None,
        success_message="Vuelve a Markety para comprobar la vinculacion.",
        timeout_seconds=240, access_type="offline", prompt="select_account consent")
    if not cred.refresh_token:
        raise VinculacionCaducada()
    return cred.refresh_token


def ahora():
    return datetime.now(ZoneInfo("America/Santiago")).isoformat(timespec="seconds")


def conectar(token):
    import requests
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google.auth.exceptions import RefreshError
    cliente = leer(CLIENTE)["installed"]
    cred = Credentials(None,refresh_token=token,client_id=cliente["client_id"],
                       client_secret=cliente["client_secret"],token_uri=cliente["token_uri"])
    try:
        cred.refresh(lambda **kw: Request()(**{**kw,"timeout":15}))
    except RefreshError as exc:
        if not exc.retryable:
            raise VinculacionCaducada() from None
        raise
    def llamar(metodo, ruta, cuerpo=None):
        respuesta = requests.request(metodo, BASE+ruta, headers={"Authorization":"Bearer "+cred.token},
                                      json=cuerpo, timeout=(5,25), allow_redirects=False)
        if respuesta.status_code in (401,403,404):
            raise VinculacionCaducada()
        respuesta.raise_for_status()
        return respuesta.json()
    return llamar


def crear(llamar, nombre):
    doc = llamar("POST","",{
        "properties":{"title":nombre,"timeZone":"America/Santiago","locale":"es_CL"},
        "sheets":[{"properties":{"title":"Resumen","sheetId":0,
            "gridProperties":{"rowCount":1000,"columnCount":25,"frozenRowCount":1}}}]})
    return doc["spreadsheetId"]


def enviar(llamar, documento, anteriores):
    base = "/"+documento
    datos = llamar("GET",base+"/values/Resumen!A:A")
    columna = datos.get("values",[])
    if columna and columna[0] != ["Jornada"]:
        raise HojaInvalida()
    indices = {}
    for i, valor in enumerate(columna[1:],2):
        if not valor or valor[0] in indices:
            raise HojaInvalida()
        indices[valor[0]] = i
    with Session() as db:
        actual = jornadas(db)
    pendientes = [dia for dia in actual if dia not in indices or anteriores.get(dia)!=actual[dia]]
    if actual and not pendientes:
        pendientes.append(max(actual))
    for dia in pendientes:
        if dia not in indices:
            indices[dia] = len(indices)+2
    if len(indices)>=1000:
        info = llamar("GET",base+"?fields=sheets(properties(sheetId,gridProperties(rowCount)))")
        limite = next(s["properties"]["gridProperties"]["rowCount"] for s in info["sheets"]
                      if s["properties"]["sheetId"]==0)
        if len(indices)+1>limite:
            llamar("POST",base+":batchUpdate",{"requests":[{"appendDimension":{
                "sheetId":0,"dimension":"ROWS","length":len(indices)+1-limite}}]})
    hora = ahora()
    lote = [{"range":"Resumen!A1:Y1","values":[COLUMNAS]}]
    for dia in pendientes:
        with Session() as db:
            db.execute(text("BEGIN"))
            valores = fila(db,dia,actual[dia],hora)
        n = indices[dia]
        lote.append({"range":f"Resumen!A{n}:Y{n}","values":[valores]})
        if len(lote)>=100:
            llamar("POST",base+"/values:batchUpdate",{"valueInputOption":"RAW","data":lote})
            lote = []
    if lote:
        llamar("POST",base+"/values:batchUpdate",{"valueInputOption":"RAW","data":lote})
    return actual, hora
