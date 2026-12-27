from sqlalchemy import JSON, ForeignKey, CheckConstraint, String
from sqlalchemy.orm import Mapped, mapped_column
from ..db import Base


class Oferta(Base):
    __tablename__ = "ofertas"
    id: Mapped[int] = mapped_column(primary_key=True)
    datos: Mapped[dict] = mapped_column(JSON)
    autor: Mapped[str]
    version: Mapped[int]


class Product(Base):
    pricing: Mapped[dict | None] = mapped_column(JSON)
    unit: Mapped[str] = mapped_column(server_default="unit")
    __tablename__ = "products"
    __table_args__ = (CheckConstraint("price > 0 AND stock >= 0"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(unique=True)
    name: Mapped[str]
    category: Mapped[str | None] = mapped_column(String(50))
    price: Mapped[int]
    untracked: Mapped[bool] = mapped_column(server_default="0")
    stock: Mapped[int]
    cost: Mapped[int | None]
    minimum: Mapped[int] = mapped_column(server_default="3")
    maximum: Mapped[int] = mapped_column(server_default="20")


class Proveedor(Base):
    __tablename__ = "proveedores"
    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str]
    contacto: Mapped[dict] = mapped_column(JSON)


class Compromiso(Base):
    __tablename__ = "agenda_proveedores"
    id: Mapped[int] = mapped_column(primary_key=True)
    proveedor: Mapped[int] = mapped_column(ForeignKey("proveedores.id"))
    tipo: Mapped[str]
    fecha: Mapped[str]
    datos: Mapped[dict] = mapped_column(JSON)
    saldo: Mapped[int]
    estado: Mapped[str]
    version: Mapped[int]


class StockRecord(Base):
    __tablename__ = "stock_records"
    id: Mapped[int] = mapped_column(primary_key=True)
    token: Mapped[str] = mapped_column(unique=True)
    actor: Mapped[str]
    created: Mapped[str]
    data: Mapped[dict] = mapped_column(JSON)


class DatedStock(Base):
    __tablename__ = "dated_stock"
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), index=True)
    expires: Mapped[str]
    remaining: Mapped[int]


class Sale(Base):
    __tablename__ = "sales"
    id: Mapped[int] = mapped_column(primary_key=True)
    token: Mapped[str] = mapped_column(unique=True)
    cashier: Mapped[str]
    shift_id: Mapped[int | None] = mapped_column(index=True)
    cost: Mapped[int | None]
    created: Mapped[str]
    receipt: Mapped[dict] = mapped_column(JSON)
    void: Mapped[dict | None] = mapped_column(JSON, nullable=True)


class Movement(Base):
    __tablename__ = "movements"
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    unit: Mapped[str] = mapped_column(server_default="unit")
    delta: Mapped[int]
    balance: Mapped[int]
    reason: Mapped[str]
    actor: Mapped[str]
    created: Mapped[str]


class Shift(Base):
    __tablename__ = "shifts"
    id: Mapped[int] = mapped_column(primary_key=True)
    opened: Mapped[str]
    actor: Mapped[str]
    day: Mapped[str]
    opening: Mapped[int | None]
    active: Mapped[bool]
    version: Mapped[int]


class CashEvent(Base):
    __tablename__ = "cash_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    shift_id: Mapped[int] = mapped_column(index=True)
    kind: Mapped[str]
    actor: Mapped[str]
    created: Mapped[str]
    data: Mapped[dict] = mapped_column(JSON)
    customer_id: Mapped[int | None]


class Customer(Base):
    __tablename__ = "customers"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    phone: Mapped[str]
    ceiling: Mapped[int]
    balance: Mapped[int]
    enabled: Mapped[bool]
    due: Mapped[int]
