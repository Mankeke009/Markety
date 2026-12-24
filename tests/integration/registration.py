"""Prueba el lanzador real de registro con dos perfiles desechables."""
import os
import subprocess
import sys
import time
from pathlib import Path

import httpx
from playwright.sync_api import sync_playwright

url = "http://127.0.0.2:8766"
profiles = set()
with httpx.Client(base_url=url,trust_env=False,headers={"X-POS":"local"}) as client:
    for i in range(2):
        proc = subprocess.Popen([sys.executable,"-m","backend.launch","--registro"],
            env={**os.environ,"POS_NO_BROWSER":"1"},stdout=subprocess.PIPE,text=True)
        try:
            line = proc.stdout.readline().strip()
            assert line.startswith("Registro de prueba"), line
            profiles.add(line.split()[-1])
            for _ in range(60):
                try:
                    assert client.get("/api/state").json()=={"setup":True}
                    break
                except httpx.ConnectError:
                    time.sleep(.2)
            else:
                raise RuntimeError("No se pudo acceder al asistente")
            if i==0:
                with sync_playwright() as p:
                    browser=p.chromium.launch(executable_path=os.getenv("POS_BROWSER",r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe"))
                    page=browser.new_page(viewport={"width":1024,"height":768})
                    page.goto(url)
                    page.get_by_role("heading",name="Registra tu negocio").wait_for(timeout=5000)
                    page.get_by_label("Nombre comercial").fill("Registro temporal")
                    page.get_by_role("button",name="Continuar").click()
                    page.get_by_role("heading",name="Contraseña de administración").wait_for(timeout=5000)
                    browser.close()
                data={"business":{"name":"Registro temporal"},"username":"test","password":"0426"}
                assert client.post("/api/setup",json={**data,"password":"123"}).status_code==422
                assert client.post("/api/setup",json=data).status_code==200
                assert client.get("/api/state").json()["role"]=="employee"
                assert client.post("/api/login",json={"password":data["password"]}).status_code==200
                assert client.get("/api/state").json()["role"]=="admin"
        finally:
            proc.terminate()
            proc.wait()
assert len(profiles)==2
assert all((Path("data")/name/"pos.sqlite").exists() for name in profiles)
print("Asistente y aislamiento de ambos registros OK")
