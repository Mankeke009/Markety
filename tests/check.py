import os
import sys
import sqlite3
import subprocess
import time
from pathlib import Path
from uuid import uuid4
import httpx
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

profile = "test-"+uuid4().hex
os.environ["POS_PROFILE"]=profile
py = sys.executable
url = "http://127.0.0.1:18765"
subprocess.run([py,"-m","alembic","upgrade","head"],check=True)
db = Path("data")/profile/"pos.sqlite"
with httpx.Client(base_url=url,trust_env=False,headers={"X-POS":"local"}) as c:
    try:
        c.get("/api/state")
    except httpx.ConnectError:
        pass
    else:
        raise RuntimeError("Detén el servicio antes de probar")
    server=subprocess.Popen([py,"-c","from backend.main import app, hosts; import uvicorn; hosts.add('127.0.0.1:18765'); uvicorn.run(app, port=18765, log_level='warning')"])
    try:
        for i in range(50):
            try:
                assert c.get("/api/state").json()=={"setup":True}
                break
            except httpx.ConnectError:
                time.sleep(.2)
        assert server.poll() is None
        user={"username":"admin","password":"temporal-prueba-245"}
        assert c.post("/api/setup",json={**user,"business":{"name":"Local","rut":"12345678-0"}}).status_code==422
        assert c.put("/api/business",json={"name":"Local"}).status_code==401
        assert c.post("/api/login",json=user,headers={"Origin":"https://example.org"}).status_code==403
        print("Validación y acceso OK")
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv("POS_BROWSER",r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe"),args=["--disable-gpu"])
            page=browser.new_page(viewport={"width":1024,"height":768})
            page.set_default_timeout(4500)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("request",lambda r:errors.append(r.url) if not r.url.startswith(url) else None)
            page.goto(url)
            label=page.get_by_label
            click=lambda s:page.get_by_role("button",name=s).click()
            def invalid(name):
                field=page.locator(f'input[name="{name}"][aria-invalid=true]')
                field.wait_for()
                assert field.evaluate("el=>getComputedStyle(el).borderTopColor")=="rgb(220, 38, 38)"
            label("RUT").fill("12.345.678-0")
            label("Correo electrónico").fill("mal")
            click("Continuar")
            for key in ("name","rut","email"):
                invalid(key)
            assert page.locator("[name=username]").count()==0
            label("Correo electrónico").fill("contacto@ejemplo.cl")
            label("Nombre comercial").fill("Minimarket Los Aromos")
            label("Razón social").fill("Comercial Los Aromos SpA")
            label("Dirección").fill("Santiago")
            label("Teléfono").fill("+56 9 1234 5678")
            label("Pie del comprobante").fill("Gracias")
            assert page.locator("input[type=file]").input_value()==""
            label("RUT").fill("12.345.678-5")
            page.route("**/api/validate-business",lambda route:route.fulfill(status=405,json={"detail":"Method Not Allowed"}),times=1)
            click("Continuar")
            page.get_by_text("El servidor necesita actualizarse.",exact=False).wait_for()
            click("Continuar")
            def fill():
                label("Usuario",exact=True).fill(user["username"])
                page.locator('[name=password]').fill(user["password"])
            page.locator('[name=username]').fill("a b")
            page.locator('[name=password]').fill("corta")
            label("Repite").press("Enter")
            for key in ("username","password","repeat"):
                invalid(key)
            fill()
            label("Repite").fill(user["password"])
            click("Crear cuenta")
            label("Dinero inicial").fill("30000")
            click("Empezar el día")
            page.get_by_role("heading",name="Carrito").wait_for()
            assert page.evaluate("document.documentElement.scrollWidth<=1024")
            click("Alternar menú")
            page.get_by_role("link",name="Inventario").click()
            page.get_by_text("Nuevo producto").wait_for()
            label("Código de barras").fill("00123")
            label("Nombre del producto").fill("Pan")
            label("Precio de venta").fill("1200")
            label("Precio de compra").fill("700")
            label("Stock inicial").fill("5")
            click("Agregar producto")
            page.get_by_text("5 uds.",exact=True).wait_for()
            page.get_by_role("link",name="Usuarios").click()
            label("Usuario",exact=True).fill("cajero1")
            page.locator('[name=password]').fill(user["password"])
            label("Repite").fill(user["password"])
            click("Crear empleado")
            page.get_by_text("Cuenta de empleado creada.").wait_for()
            click("Cerrar sesión")
            page.get_by_role("heading",name="Iniciar sesión").wait_for()
            fill()
            label("Usuario",exact=True).fill("cajero1")
            click("Ingresar")
            page.get_by_role("heading",name="Carrito").wait_for()
            assert page.get_by_role("link",name="Configuración").count()==0
            assert page.evaluate("document.documentElement.scrollWidth<=1024")
            click("Productos")
            page.get_by_text("Pan",exact=False).first.wait_for()
            label("Buscar producto").fill("00123")
            page.locator(".catalog").get_by_text("Pan",exact=False).first.wait_for()
            label("Buscar producto").press("Enter")
            page.get_by_role("link",name="Inventario").click()
            page.get_by_role("button",name="Agregar al carrito Pan").click()
            page.get_by_text("Pan · 2 uds. en el carrito").wait_for()
            page.get_by_text("5 uds.",exact=True).wait_for()
            page.get_by_role("link",name="Ver carrito").click()
            page.get_by_text("Total $2.400",exact=True).wait_for()
            label("Efectivo recibido").fill("3000")
            click("Nueva venta")
            page.get_by_text("Carrito vacío").wait_for()
            label("Buscar producto").fill("00123")
            page.locator(".catalog").get_by_text("Pan",exact=False).first.wait_for()
            label("Buscar producto").press("Enter")
            label("Efectivo recibido").fill("2000")
            page.get_by_role("button",name="Venta 1",exact=True).click()
            assert label("Efectivo recibido").input_value()=="3000"
            click("Registrar venta")
            page.get_by_text("Comprobante interno #1").wait_for()
            page.get_by_text("Vuelto $600").wait_for()
            page.get_by_text("Simulación de impresión",exact=True).wait_for()
            wide=page.locator(".thermal").bounding_box()["width"]
            click("58 mm")
            assert page.locator(".thermal").bounding_box()["width"]<wide
            page.get_by_role("button",name="Venta 2",exact=True).click()
            assert label("Efectivo recibido").input_value()=="2000"
            page.get_by_text("3 uds. en stock").wait_for()
            page.once("dialog",lambda dialog:dialog.accept())
            click("Cerrar venta 2")
            page.get_by_text("Carrito vacío").wait_for()
            click("Historial")
            page.get_by_text("Simulado · 58 mm").wait_for()
            print("Ventas independientes, stock compartido y simulación 58/80 mm OK")
            page.get_by_role("link",name="Caja",exact=True).click()
            label("Efectivo contado").fill("32400")
            label("Fondo para mañana").fill("30000")
            page.once("dialog",lambda dialog:dialog.accept())
            click("Confirmar cierre")
            page.get_by_text("Cierre de jornada #1").wait_for()
            assert not page.get_by_text("Ganancia estimada").count()
            assert not page.get_by_role("button",name="Reabrir caja").count()
            assert page.get_by_role("button",name="Anular").count()==0
            page.get_by_role("link",name="Inventario").click()
            page.get_by_text("3 uds.",exact=True).wait_for()
            assert page.get_by_role("button",name="Editar").count()==0
            click("Cerrar sesión")
            fill()
            click("Ingresar")
            page.get_by_role("link",name="Punto de venta").click()
            page.once("dialog",lambda dialog:dialog.accept())
            click("Reabrir caja")
            click("Historial")
            page.get_by_role("button",name="#1").click()
            page.once("dialog",lambda dialog:dialog.accept("Prueba de devolución"))
            click("Anular")
            page.get_by_text("Anulada por",exact=False).wait_for()
            page.get_by_role("link",name="Inventario").click()
            page.get_by_text("5 uds.",exact=True).wait_for()
            print("Empleado, lector simulado, venta, vuelto y anulación OK")
            page.get_by_role("link",name="Configuración").click()
            label("Nombre comercial").fill("Mercado Dos")
            label("Tema oscuro").check()
            label("Color principal").fill("#803377")
            from PIL import Image
            from io import BytesIO
            buf=BytesIO()
            Image.new("RGB",(128,128),"red").save(buf,format="PNG")
            page.locator("input[type=file]").set_input_files({"name":"test.png","mimeType":"image/png","buffer":buf.getvalue()})
            click("Guardar cambios")
            page.get_by_text("Configuración guardada.").wait_for()
            page.reload()
            page.locator(".dark aside img").wait_for()
            assert label("Nombre comercial").input_value()=="Mercado Dos"
            assert label("Color principal").input_value()=="#803377"
            click("Cerrar sesión")
            fill()
            page.locator('[name=username]').fill("otro")
            click("Ingresar")
            invalid("username")
            fill()
            page.locator('[name=password]').fill("otra-clave-incorrecta")
            click("Ingresar")
            invalid("password")
            fill()
            click("Ingresar")
            page.get_by_role("heading",name="Carrito").wait_for()
            assert not errors,errors
            page.get_by_role("link",name="Clientes y fiados").click()
            label("Nombre y apellido").fill("Prueba de interfaz")
            label("Límite de crédito").fill("5000")
            click("Guardar cliente")
            page.get_by_text("Datos guardados.").wait_for()
            page.get_by_role("link",name="Punto de venta").click()
            label("Buscar producto").fill("00123")
            page.locator(".catalog").get_by_text("Pan",exact=False).first.wait_for()
            label("Buscar producto").press("Enter")
            note="Retira mañana a las 10."
            page.get_by_text("Agregar nota (opcional)",exact=True).click()
            label("Nota interna").fill(note)
            assert page.locator('.payment textarea').input_value()==note
            page.get_by_role("link",name="Inventario").click()
            page.get_by_role("button",name="Agregar al carrito Pan").click()
            page.get_by_role("link",name="Ver carrito").click()
            click("Restar Pan")
            assert label("Nota interna").input_value()==note
            click("Nueva venta")
            page.get_by_text("Carrito vacío").wait_for()
            page.get_by_role("button",name="Venta 1",exact=True).click()
            page.get_by_text("Editar nota interna").click()
            assert label("Nota interna").input_value()==note
            label("Medio de pago").select_option(label="Fiado")
            label("Cliente para fiado").select_option("1")
            click("Registrar venta")
            page.get_by_text("Comprobante interno #2").wait_for()
            page.get_by_text(note,exact=True).wait_for()
            page.emulate_media(media="print")
            assert not page.get_by_text(note,exact=True).is_visible()
            assert page.locator(".thermal").is_visible()
            assert not page.locator(".preview-tools").is_visible()
            assert not page.locator(".sale-tabs").is_visible()
            page.emulate_media(media="screen")
            click("Volver a venta")
            click("Historial")
            page.get_by_role("button",name="Con nota").click()
            page.get_by_text(note,exact=True).wait_for()
            page.get_by_text("Prueba de interfaz",exact=False).wait_for()
            page.once("dialog",lambda dialog:dialog.accept("Prueba de fiado"))
            click("Anular")
            page.get_by_text("Anulada por",exact=False).wait_for()
            page.get_by_role("link",name="Informes").click()
            click("Consultar esta semana")
            page.get_by_text("0 ventas",exact=True).wait_for()
            from tests.e2e.weighted import verify_weight
            verify_weight(page)
            assert not errors,errors
            browser.close()
            print("Alta, panel, navegación, personalización, persistencia y reingreso OK")
        from tests.api.commerce import verify
        verify(c,user)
        assert c.post("/api/setup",json={**user,"business":{"name":"Otro"}}).status_code==409
        for i in range(5):
            assert c.post("/api/login",json={**user,"password":"clave-incorrecta"}).status_code==401
        assert c.post("/api/login",json=user).status_code==429
        with sqlite3.connect(db) as conn:
            assert conn.execute("select password_hash from users").fetchone()[0].startswith("$argon2id$")
            assert conn.execute("pragma integrity_check").fetchone()==("ok",)
        print("Alta única, límite de intentos, hash e integridad OK")
    finally:
        server.terminate()
        server.wait()
