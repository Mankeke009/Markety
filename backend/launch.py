import os
import socket
import webbrowser
import sys
from uuid import uuid4
from threading import Thread
from time import sleep

import uvicorn
from alembic import command
from alembic.config import Config


def open_when_ready(server: uvicorn.Server, url: str) -> None:
    for _ in range(150):
        if server.started:
            webbrowser.open(url)
            return
        sleep(.1)


if __name__ == "__main__":
    registration = sys.argv[1:] == ["--registro"] and os.getenv("POS_NO_BROWSER") == "1"
    if sys.argv[1:] and not registration:
        raise SystemExit("Opción no disponible.")
    # Otra dirección de loopback separa las cookies de la caja en uso.
    host, port = ("127.0.0.2", 8766) if registration else ("127.0.0.1", 8765)
    url = f"http://{host}:{port}"
    with socket.socket() as listener:
        try:
            listener.bind((host, port))
        except OSError:
            raise SystemExit(f"Puerto {port} no disponible. Cierra el servicio anterior.")
        if registration:
            profile = "registro-" + uuid4().hex[:16]
            os.environ["POS_PROFILE"] = profile
            print(f"Registro de prueba en {url} | Perfil: {profile}", flush=True)
        command.upgrade(Config("alembic.ini"), "head")
        from .main import app, hosts
        if registration:
            hosts.clear()
            hosts.add(f"{host}:{port}")
        server = uvicorn.Server(uvicorn.Config(app, host=host, port=port))
        if not os.getenv("POS_NO_BROWSER"):
            Thread(target=open_when_ready, args=(server,url), daemon=True).start()
        server.run(sockets=[listener])
