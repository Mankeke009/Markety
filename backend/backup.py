"""Copias locales con el servicio detenido. La restauración exige un perfil nuevo."""
import argparse
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from contextlib import closing
from .db import path, profile, root


def copy(source: Path, destination: Path) -> None:
    with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True)) as src:
        if src.execute("PRAGMA integrity_check").fetchall()!=[("ok",)]:
            raise ValueError("La copia contiene errores")
        revision = src.execute("SELECT version_num FROM alembic_version").fetchall()
        if len(revision) != 1 or revision[0][0] not in ("001","002","003","004","005","006","007","008","009","010"):
            raise ValueError("Versión incompatible")
        version = int(revision[0][0])
        if version >= 10:
            src.execute("SELECT id,datos,autor,version FROM ofertas LIMIT 1")
            for table in ("business","products"):
                src.execute(f"SELECT pricing FROM {table} LIMIT 1")
        if version >= 9:
            src.execute("SELECT untracked FROM products LIMIT 1")
            src.execute("SELECT unit FROM movements LIMIT 1")
        if version >= 8:
            src.execute("SELECT id,nombre,contacto FROM proveedores LIMIT 1")
            src.execute("SELECT proveedor,tipo,fecha,datos,saldo,estado,version FROM agenda_proveedores LIMIT 1")
        if version >= 7:
            src.execute("SELECT stock_min,stock_max FROM business LIMIT 1")
        if version >= 6:
            src.execute("SELECT maximum FROM products LIMIT 1")
            src.execute("SELECT token,actor,created,data FROM stock_records LIMIT 1")
            src.execute("SELECT product_id,expires,remaining FROM dated_stock LIMIT 1")
        if version >= 5:
            src.execute("SELECT category FROM products LIMIT 1")
        if version >= 4:
            src.execute("SELECT unit FROM products LIMIT 1")
        if version >= 3:
            src.execute("SELECT opening,active FROM shifts LIMIT 1")
            src.execute("SELECT shift_id,data FROM cash_events LIMIT 1")
            src.execute("SELECT balance FROM customers LIMIT 1")
            src.execute("SELECT cost,shift_id FROM sales LIMIT 1")
        if revision != [("001",)]:
            src.execute("SELECT active FROM users LIMIT 1")
            src.execute("SELECT id,price,stock FROM products LIMIT 1")
            src.execute("SELECT id,receipt,void FROM sales LIMIT 1")
            src.execute("SELECT product_id,delta FROM movements LIMIT 1")
        src.execute("SELECT id,settings FROM business LIMIT 1")
        src.execute("SELECT username,password_hash,role FROM users LIMIT 1")
        destination.touch(exist_ok=False)
        with closing(sqlite3.connect(destination)) as dst:
            src.backup(dst)
            if dst.execute("PRAGMA integrity_check").fetchall()!=[("ok",)]:
                raise ValueError("Error de integridad")
    print(destination)


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--restaurar",type=Path)
    args=parser.parse_args()
    try:
        if args.restaurar:
            copy(args.restaurar,path)
        else:
            folder=root/"backups"
            folder.mkdir(exist_ok=True)
            stamp=datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
            copy(path,folder/f"{profile}-{stamp}.sqlite")
    except FileExistsError:
        parser.error("El perfil ya existe. Usa otro nombre.")
    except (OSError,sqlite3.Error,ValueError):
        parser.error("Revisa permisos, versión e integridad del archivo.")
