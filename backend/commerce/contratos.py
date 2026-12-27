from typing import Literal
from ..domain import Objetivo
from pydantic import BaseModel, ConfigDict, Field


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)


class StockLimits(Input):
    minimum: int = Field(ge=0, le=9999)
    maximum: int = Field(ge=1, le=9999)


class Item(Input):
    pricing: Objetivo | None = None
    category: str = Field(default="", max_length=50, pattern=r"^[^\x00-\x1f]*$")
    cost: int | None = Field(default=None,ge=0,le=999999999)

    name: str = Field(min_length=2, max_length=100)
    code: str = Field(min_length=1, max_length=64)
    price: int = Field(ge=1, le=999999999)


class EditItem(Item):
    unit: Literal["unit","kg"] | None = None
    new_stock: int | None = Field(default=None, ge=0, le=9999999)
    untracked: bool | None = None
    previous_stock: int | None = None


class NewItem(Item):
    untracked: bool = False
    unit: Literal["unit","kg"] = "unit"
    stock: int = Field(ge=0, le=9999999)


class Reason(Input):
    reason: str = Field(min_length=3, max_length=150)


class Adjustment(Reason):
    delta: int = Field(ge=-9999999, le=9999999)


class Line(Input):
    unit: Literal["unit","kg"] = "unit"
    id: int = Field(gt=0, le=2147483647)
    quantity: int = Field(gt=0, le=99999)
    price: int = Field(gt=0, le=999999999)


class Order(Input):
    ahorro: int = Field(default=0, ge=0, le=9999999999999999)
    note: str = Field(default="", max_length=500)
    token: str = Field(pattern=r"^[a-f0-9-]{36}$")
    lines: list[Line] = Field(min_length=1,max_length=100)
    discount: int = Field(ge=0,le=999999999)
    shift_id: int = Field(gt=0)
    method: Literal["Efectivo","Tarjeta","Transferencia","Fiado","Mixto"]
    customer_id: int | None = Field(default=None,gt=0,le=2147483647)
    parts: dict[Literal["Efectivo","Tarjeta","Transferencia","Fiado"],int] | None = None
    paid: int = Field(ge=0,le=999999999999)
