from sqlalchemy import JSON, ForeignKey, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column
from ..db import Base


class Product(Base):
    unit: Mapped[str] = mapped_column(server_default="unit")
    __tablename__ = "products"
    __table_args__ = (CheckConstraint("price > 0 AND stock >= 0"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(unique=True)
    name: Mapped[str]
    price: Mapped[int]
    stock: Mapped[int]
    cost: Mapped[int | None]
    minimum: Mapped[int] = mapped_column(server_default="3")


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
