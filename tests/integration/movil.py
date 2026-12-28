"""Prueba aislada. Sin --google no hay tráfico externo."""
import os
import sys
import time
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4
from unittest.mock import patch
from alembic import command
from alembic.config import Config

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
os.environ["POS_PROFILE"]="test-"+uuid4().hex
from backend.db import Session,engine,path
from backend.commerce.modelos import Shift,Sale,CashEvent
from backend.movil.servicio import Servicio
from backend.movil import sheets
from backend.movil.seguro import leer


def preparar():
    command.upgrade(Config("alembic.ini"),"head")
    with Session.begin() as db:
        for i in [1,2]:
            dia=f"2026-01-0{i}"
            inicio=dia+"T10:00:00-03:00"
            db.add(Shift(id=i,opened=inicio,actor="Prueba",day=dia,version=1,active=i==2))
            ticket=dict(total=4500,subtotal=5000,payments={"Efectivo":4500},lines=[
                dict(id=1,name="Ejemplo unidades",quantity=2,amount=2000,unit="unit"),
                dict(id=2,name="Ejemplo kilos",quantity=1500,amount=3000,unit="kg")])
            db.add(Sale(token=str(uuid4()),cashier="Prueba",created=inicio,shift_id=i,
                        receipt=ticket,cost=3000 if i==1 else None))
        db.add(CashEvent(shift_id=1,kind="Gasto",actor="Prueba",created=inicio,data={"amount":100}))


def esperar(s):
    for _ in range(1500):
        estado=s.estado()
        if not estado["trabajo"]:
            return estado
        time.sleep(.2)
    raise TimeoutError()


def prueba(local):
    with TemporaryDirectory() as temp:
        archivo=Path(temp)/"cuenta.dpapi"
        s=Servicio(archivo)
        s.iniciar()
        assert not s.estado()["activo"]
        s.solicitar("vincular")
        estado=esperar(s)
        assert estado["vinculado"] and not estado["documento"],estado["error"]
        assert leer(archivo)["token"].encode() not in archivo.read_bytes()
        s.solicitar("activar",60)
        estado=esperar(s)
        assert estado["ultima"] and estado["jornadas"]==2,estado["error"]
        doc=estado["documento"]
        cliente=sheets.conectar(leer(archivo)["token"])
        def filas():
            return cliente("GET","/"+doc+"/values/Resumen!A:Y?valueRenderOption=UNFORMATTED_VALUE")["values"]
        inicio=filas()
        assert len(inicio)==3 and inicio[1][1:5]==[4500,1400,1,0]
        assert inicio[2][2:5]==["",1,1]
        assert inicio[1][8]==2 and inicio[1][14]==1.5 and inicio[1][20]==2700
        s.detener()
        s=Servicio(archivo)
        with Session.begin() as db:
            db.get(Sale,2).void={"reason":"Prueba"}
            db.get(Shift,2).version+=1
            db.get(Shift,2).active=False
        if local:
            with patch.object(sheets,"conectar",side_effect=ConnectionError):
                s.iniciar()
                assert esperar(s)["error"]
            s.cierre()
        else:
            s.iniciar()
        assert not esperar(s)["error"]
        final=filas()
        assert len(final)==3 and final[2][1:6]==[0,0,0,0,"Cerrada"]
        assert not any(final[2][7:])
        s.solicitar("pausar")
        s.cierre()
        assert not s.estado()["trabajo"]
        s.solicitar("enviar")
        assert not esperar(s)["error"]
        s.solicitar("desvincular")
        assert not archivo.exists()
        s.detener()
        if not local:
            print("https://docs.google.com/spreadsheets/d/"+doc+"/edit")
        print("Resumen, utilidad, rankings, reinicio, actualización, anulación y desconexión OK")


if __name__=="__main__":
    preparar()
    if sys.argv[1:]==["--google"]:
        original=sheets.crear
        with patch.object(sheets,"crear",lambda c,n:original(c,"Markety · Prueba aislada de sincronización")):
            prueba(False)
    else:
        tabla={}
        def simular(metodo,ruta,cuerpo=None):
            if metodo=="GET":
                return {"values":[r[:1] if ruta.endswith("A:A") else r for r in tabla.values()]}
            for bloque in cuerpo["data"]:
                tabla[bloque["range"]]=bloque["values"][0]
        with patch.object(sheets,"crear",return_value="simulada"), patch.object(
                sheets,"autorizar",return_value="prueba-local"), patch.object(sheets,"conectar",return_value=simular):
            prueba(True)
    engine.dispose()
