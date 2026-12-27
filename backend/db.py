import os
import re
from pathlib import Path
from sqlalchemy import create_engine, JSON, URL
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

profile = os.getenv("POS_PROFILE", "principal")
if not re.fullmatch("[a-z0-9_-]{1,40}", profile):
    raise ValueError("Perfil inválido")
root = Path(__file__).resolve().parents[1]
folder = root / "data" / profile
folder.mkdir(parents=True, exist_ok=True)
path = folder / "pos.sqlite"
engine = create_engine(URL.create("sqlite", database=str(path)), hide_parameters=True)
Session = sessionmaker(engine)


class Base(DeclarativeBase):
    pass


class Store(Base):
    __tablename__ = "business"
    id: Mapped[int] = mapped_column(primary_key=True)
    pricing: Mapped[dict | None] = mapped_column(JSON)
    settings: Mapped[dict] = mapped_column(JSON)
    stock_min: Mapped[int] = mapped_column(server_default="3")
    stock_max: Mapped[int] = mapped_column(server_default="20")


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[str]
    active: Mapped[bool] = mapped_column(default=True,server_default="1")
