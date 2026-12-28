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
            def desbloquear():
                click("Modo administrador")
                page.locator('dialog [name=password]').fill(user["password"])
                click("Desbloquear")
                page.get_by_role("link",name="Configuración").wait_for()

            page.locator('[name=password]').fill("corta")
            label("Repite").press("Enter")
            for key in ("password","repeat"):
                invalid(key)
            page.locator('[name=password]').fill(user["password"])
            label("Repite").fill(user["password"])
            click("Guardar y comenzar")
            desbloquear()
            label("Dinero inicial").fill("30000")
            click("Empezar el día")
            page.locator("dialog[open]").press("Escape")
            click("Empezar el día")
            click("Abrir caja")
            page.get_by_role("heading",name="Carrito").wait_for()
            assert page.evaluate("document.documentElement.scrollWidth<=1024")
            click("Alternar menú")
            assert page.locator("aside").bounding_box()["width"]==76
            click("Alternar menú")
            assert not page.locator("aside").is_visible()
            click("Alternar menú")
            assert page.locator("aside").bounding_box()["width"]>100
            click("Alternar menú")
            page.get_by_role("link",name="Inventario").click()
            page.get_by_text("Nuevo producto").wait_for()
            label("Código de barras").fill("00123")
            label("Nombre del producto").fill("Pan")
            label("Tipo de producto").fill("Panadería")
            label("Precio de compra").fill("1000")
            click("Usar sugerido")
            assert label("Precio de venta").input_value()=="1300"
            def alineados(a,b):
                izq,der=label(a).bounding_box(),label(b).bounding_box()
                assert abs(izq["y"]-der["y"])<1 and izq["height"]==der["height"]==44,(izq,der)
            label("Personalizar utilidad").check()
            alineados("Ganancia (%)","Redondear a")
            label("Calcular ganancia").select_option("margen")
            click("Usar sugerido")
            assert label("Precio de venta").input_value()=="1429"
            label("Redondear a").select_option("50")
            click("Usar sugerido")
            assert label("Precio de venta").input_value()=="1450"
            label("Precio de venta").fill("1200")
            label("Precio de compra").fill("700")
            label("Stock inicial").fill("5")
            click("Agregar producto")
            page.get_by_text("5 uds.",exact=True).wait_for()
            click("Editar")
            assert label("Calcular ganancia").input_value()=="margen"
            page.locator("dialog [name=category]").fill("Granel")
            page.locator("dialog [name=unit]").select_option("kg")
            page.locator("dialog [name=new_stock]").fill("1.25")
            click("Guardar cambios")
            page.get_by_text("1,250 kg",exact=True).first.wait_for()
            click("Editar")
            assert page.locator("dialog [name=category]").input_value()=="Granel"
            page.locator("dialog [name=category]").fill("Panadería")
            page.locator("dialog [name=unit]").select_option("unit")
            page.locator("dialog [name=new_stock]").fill("5")
            click("Guardar cambios")
            page.locator("dialog[open]").wait_for(state="hidden")
            click("Ajustar")
            page.get_by_role("heading",name="Ajustar stock").wait_for()
            for delta,stock in [("1","6 uds."),("-1","5 uds.")]:
                if delta=="-1":
                    click("Ajustar")
                page.locator("[name=delta]").fill(delta)
                page.locator("[name=reason]").fill("Control de prueba")
                click("Guardar cambios")
                page.get_by_text(stock,exact=True).wait_for()
            page.get_by_role("link",name="Usuarios").click()
            label("Usuario",exact=True).fill("cajero1")
            page.locator('[name=password]').fill(user["password"])
            label("Repite").fill(user["password"])
            click("Crear empleado")
            page.get_by_text("Cuenta de empleado creada.").wait_for()
            click("Bloquear administración")
            page.get_by_role("button",name="Modo administrador").wait_for()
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
            click("Confirmar cierre")
            page.locator("dialog[open]").get_by_text("Cancelar").click()
            click("Confirmar cierre")
            click("Cerrar caja")
            page.get_by_text("Cierre de jornada #1").wait_for()
            assert not page.get_by_text("Ganancia estimada").count()
            assert not page.get_by_role("button",name="Reabrir caja").count()
            assert page.get_by_role("button",name="Anular").count()==0
            page.get_by_role("link",name="Inventario").click()
            page.get_by_text("3 uds.",exact=True).wait_for()
            assert page.get_by_role("button",name="Editar").count()==0
            desbloquear()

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
            page.get_by_text("Panel móvil · Google Sheets",exact=True).press("Enter")
            page.get_by_text("Sin vincular",exact=True).wait_for()
            assert page.get_by_role("button",name="Vincular cuenta de Google").is_visible()
            assert page.evaluate("document.documentElement.scrollWidth<=1024")
            label("Nombre comercial").fill("Mercado Dos")
            label("Tema oscuro").check()
            label("Color principal").fill("#803377")
            assert page.locator("aside").evaluate("el=>getComputedStyle(el).backgroundColor")=="rgb(128, 51, 119)"
            label("Color de barra lateral").fill("#123456")
            from PIL import Image
            from io import BytesIO
            buf=BytesIO()
            Image.new("RGB",(2048,1400),"red").save(buf,format="PNG")
            def cargar(size):
                page.locator("input[type=file]").set_input_files({"name":"logo.png","mimeType":"image/png","buffer":buf.getvalue().ljust(size,b" ")})
            cargar(1024*1024+1)
            invalid("logo")
            cargar(1024*1024)
            page.locator("dialog canvas").press("ArrowLeft")
            page.locator("dialog input[type=range]").press("ArrowRight")
            click("Aplicar recorte")
            page.locator("input[type=file]").set_input_files({"name":"test.png","mimeType":"image/png","buffer":buf.getvalue()})
            page.locator("dialog canvas").press("Escape")
            click("Guardar cambios")
            page.get_by_text("Configuración guardada.").wait_for()
            page.reload()
            page.locator(".dark aside img").wait_for()
            desbloquear()
            assert label("Nombre comercial").input_value()=="Mercado Dos"
            assert label("Color principal").input_value()=="#803377"
            assert page.locator("aside").evaluate("el=>getComputedStyle(el).backgroundColor")=="rgb(18, 52, 86)"
            click("Bloquear administración")
            click("Modo administrador")
            page.locator('dialog [name=password]').fill("otra-clave-incorrecta")
            click("Desbloquear")
            invalid("password")
            page.locator('dialog [name=password]').fill(user["password"])
            click("Desbloquear")
            page.get_by_role("link",name="Configuración").wait_for()

            page.get_by_role("heading",name="Carrito").wait_for()
            assert not errors,errors
            page.get_by_role("link",name="Clientes y fiados").click()
            click("Nuevo cliente")
            page.keyboard.press("Escape")
            assert not page.locator(".client-dialog").is_visible()
            click("Nuevo cliente")
            label("Nombre y apellido").fill("Prueba de interfaz")
            label("Teléfono").fill("+56 9 1234 5678")
            label("Límite de crédito").fill("5000")
            click("Guardar cliente")
            page.get_by_text("Cliente registrado.").wait_for()
            label("Buscar cliente").fill("912345678")
            page.get_by_role("button",name="Ver ficha de Prueba de interfaz").press("Enter")
            page.get_by_text("Sin movimientos registrados.").wait_for()
            click("Cerrar ficha")
            assert page.locator(".client-scroll").evaluate("el=>el.scrollWidth<=el.clientWidth")
            if os.getenv("POS_CAPTURE"):
                page.screenshot(path=".tools/client-list.png")
                click("Nuevo cliente")
                page.screenshot(path=".tools/client-form.png")
                click("Cancelar")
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
            from tests.e2e.supply import verify_supply
            verify_supply(page)
            from tests.e2e.proveedores import verificar
            verificar(page)
            page.get_by_role("link",name="Inventario").click()
            click("Ofertas")
            click("Nueva oferta")
            label("Nombre de la oferta").fill("Pan del día")
            alineados("Tipo de oferta","Precio especial (CLP)")
            label("Precio especial (CLP)").fill("1000")
            click("Añadir Pan ·")
            click("Guardar oferta")
            page.get_by_text("Pan del día · $1.000").wait_for()
            assert page.evaluate("document.documentElement.scrollWidth<=1024")
            page.get_by_role("link",name="Punto de venta").click()
            label("Buscar producto").fill("00123")
            label("Buscar producto").press("Enter")
            page.get_by_text("Ahorro en ofertas $200").wait_for()
            page.get_by_role("link",name="Inventario").click()
            click("Ofertas")
            click("Desactivar")
            page.locator(".row small").filter(has_text="Desactivada").wait_for()
            page.clock.install()
            desbloquear()
            page.clock.fast_forward(3600000)
            page.get_by_role("button",name="Bloquear administración").wait_for()
            assert next(cookie for cookie in page.context.cookies() if cookie["name"]=="pos")["expires"]==-1
            assert not errors,errors
            browser.close()
            print("Alta, panel, navegación, personalización, persistencia y reingreso OK")
        from tests.api.commerce import verify
        verify(c,user)
        assert c.post("/api/login",json=user).status_code==200
        new_key="0427"
        assert c.post("/api/admin/password",json={"password":new_key,"current":user["password"]}).status_code==200
        assert c.get("/api/state").json()["role"]=="employee"
        assert c.post("/api/login",json=user).status_code==401
        user["password"]=new_key
        assert c.post("/api/login",json={"password":new_key}).status_code==200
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
