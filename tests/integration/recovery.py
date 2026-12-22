"""Comprueba actualización 001 → 002 → 003 y recuperación."""
import os
import sqlite3
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
os.environ["POS_PROFILE"]="test-"+uuid4().hex

from alembic import command
from alembic.config import Config
from backend.backup import copy
from backend.db import path,engine

config=Config("alembic.ini")
command.upgrade(config,"001")
with sqlite3.connect(path) as db:
    db.execute("""INSERT INTO business VALUES (1,'{"name":"Prueba"}')""")
    db.execute("INSERT INTO users VALUES (1,'prueba','inactivo','admin')")
db.close()
with TemporaryDirectory() as folder:
    copy(path,Path(folder)/"old.sqlite")
    command.upgrade(config,"002")
    with sqlite3.connect(path) as db:
        db.execute("INSERT INTO products VALUES (1,'012','Pan',990,2)")
        db.execute("""INSERT INTO sales(id,token,cashier,created,receipt)
            VALUES (1,'prev','prueba','2026-01-01','{}')""")
    db.close()
    copy(path,Path(folder)/"previous.sqlite")
    command.upgrade(config,"003")
    copy(path,Path(folder)/"register.sqlite")
    command.upgrade(config,"head")
    command.check(config)
    engine.dispose()
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT username,role,active FROM users").fetchone()==("prueba","admin",1)
        assert db.execute("SELECT shift_id,cost FROM sales").fetchone()==(None,None)
        db.execute("INSERT INTO shifts VALUES(1,'2026-01-02','prueba','2026-01-02',NULL,1,1)")
    db.close()
    backup=Path(folder)/"new.sqlite"
    restored=Path(folder)/"restored.sqlite"
    copy(path,backup)
    copy(backup,restored)
    with sqlite3.connect(restored) as db:
        assert db.execute("SELECT code,stock,unit FROM products").fetchone()==("012",2,"unit")
        assert db.execute("SELECT opening,active FROM shifts").fetchone()==(None,1)
        assert db.execute("SELECT settings FROM business").fetchone()[0]=='{"name":"Prueba"}'
    db.close()
    try:
        copy(backup,restored)
    except FileExistsError:
        pass
    else:
        raise AssertionError("Destino sobrescrito")
print("Migración, negocio, permisos, respaldo y restauración OK")
