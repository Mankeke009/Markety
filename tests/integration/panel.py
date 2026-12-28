"""Prueba local del panel con un libro simulado, sin acceder a Google."""
import json
import os
from pathlib import Path
from movil import preparar, Session, engine, sheets
from backend.db import Store
from backend.commerce.modelos import Proveedor, Compromiso
from backend.movil import panel
from backend.routes.movil import Visibilidad
from playwright.sync_api import sync_playwright

preparar()
with Session.begin() as db:
    db.add(Store(id=1, settings=dict(name="Prueba",modules=["proveedores"],logo="x"*45000)))
    db.add(Proveedor(id=1,nombre="Panadería",contacto={"telefono":"privado"}))
    db.flush()
    for tipo in ["Entrega","Pago"]:
        db.add(Compromiso(proveedor=1,tipo=tipo,fecha="2026-01-03",estado="Pendiente",
                          saldo=2300,datos={"detalle":"Pan fresco"},version=1))

libro={"Resumen":[]}
def simular(metodo,ruta,cuerpo=None):
    if metodo=="GET":
        return {"values":[], "sheets":[{"properties":dict(title=k,sheetId=v,gridProperties={"rowCount":10})}
                                       for k,v in panel.PESTANAS.items() if k in libro]}
    for bloque in cuerpo.get("data",[]):
        libro["Resumen"].extend(bloque["values"])
    for peticion in cuerpo.get("requests",[]):
        if "updateCells" in peticion:
            c=peticion["updateCells"]
            titulo=next(k for k,v in panel.PESTANAS.items() if v==c["range"]["sheetId"])
            libro[titulo]=[[next(iter(v["userEnteredValue"].values())) for v in r["values"]] for r in c["rows"]]

sheets.enviar(simular,"local",{})
def enviar(**opciones):
    panel.escribir(simular,"local",Visibilidad(**opciones).model_dump(),"2026-01-02T12:00:00-03:00",60)
enviar(marca=True,proveedores=True,entregas=True)
assert len(libro["MarketyPanel"])==3 and len(libro["Entregas"])==2
assert "privado" not in str(libro) and "Pago" not in str(libro["Entregas"])
enviar(proveedores=True,entregas=True,pagos=True)
assert len(libro["MarketyPanel"])==1
web=Path("frontend/src/modulos/movil/web")
servidor=(web/"Servidor.gs").read_text(encoding="utf8")
html=(web/"Panel.html").read_text(encoding="utf8")
dobles="""
const Session={getActiveUser:()=>({getEmail:()=> 'yo'}), getEffectiveUser:()=>({getEmail:()=> 'yo'})}
const Utilities={formatDate:()=> '2026-01-02'}
const SpreadsheetApp={openById:()=>({getSheetByName:n=>({
 getLastRow:()=>libro[n].length,getDataRange:()=>({getValues:()=>libro[n]}),
 getRange:(r,c,h,w)=>({getValues:()=>libro[n].slice(r-1,r-1+h).map(f=>f.slice(c-1,c-1+w))})
})})}
const google={script:{run:{withFailureHandler(){return this},withSuccessHandler(fn){this.fn=fn;return this},
consultar:d=>google.script.run.fn(consultar(d))}}}
"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("POS_BROWSER",r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe"),args=["--disable-gpu"])
    for ancho in (360,1024):
        page=browser.new_page(viewport={"width":ancho,"height":768},offline=True)
        page.set_content(html.replace("<script>","<script>const libro="+json.dumps(libro)+";"+dobles+servidor+"</script><script>"))
        contenido=page.locator("#contenido")
        assert "4.500" in contenido.inner_text(), contenido.inner_text()
        assert "desactualizada" in page.inner_text("#aviso")
        page.get_by_text("Kilos",exact=True).press("Enter")
        assert "Ejemplo kilos" in contenido.inner_text()
        page.press("#proveedores","Enter")
        page.press("#otro","Enter")
        assert "Pan fresco" in contenido.inner_text() and "2.300" in contenido.inner_text()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.evaluate("()=>{Session.getActiveUser=()=>({getEmail:()=>''});try{consultar('')}catch{return true}}")
        page.close()
    browser.close()
enviar()
assert len(libro["Entregas"])==1
engine.dispose()
print("Panel local, agenda opcional, teclado y privacidad OK")
