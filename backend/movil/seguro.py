"""Archivos locales cifrados para el usuario de Windows."""
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from ..db import root, folder

CLIENTE = root / "data" / "google.dpapi"
CUENTA = folder / "movil.dpapi"


def guardar(path, datos):
    import win32crypt
    blob = win32crypt.CryptProtectData(json.dumps(datos).encode(), "Markety", None, None, None, 1)
    with NamedTemporaryFile(dir=path.parent, delete=False, prefix=path.name+".") as tmp:
        tmp.write(blob)
    Path(tmp.name).replace(path)


def leer(path):
    import win32crypt
    return json.loads(win32crypt.CryptUnprotectData(path.read_bytes(), None, None, None, 1)[1])


def importar(path):
    cliente = json.loads(path.read_text(encoding="utf-8-sig"))["installed"]
    if (cliente["project_id"] != "markety-519023"
            or not cliente["client_id"].startswith("272968370949-")
            or not cliente["client_id"].endswith(".apps.googleusercontent.com")
            or not cliente["client_secret"]
            or cliente["auth_uri"] != "https://accounts.google.com/o/oauth2/auth"
            or cliente["token_uri"] != "https://oauth2.googleapis.com/token"):
        raise ValueError()
    guardar(CLIENTE, {"installed": {k: cliente[k] for k in
            ("client_id","client_secret","auth_uri","token_uri","project_id")}})


if __name__ == "__main__":
    import sys
    try:
        importar(Path(sys.argv[1]))
        leer(CLIENTE)
    except Exception:
        raise SystemExit("No se pudo instalar el cliente de Markety Desktop.")
    print("Cliente de escritorio protegido. Falta vincular cada perfil.")
