from typing import Annotated, Literal
from pydantic import Field

from .contratos import Input

Amount=Annotated[int,Field(ge=0,le=999999999999)]
Positive=Annotated[int,Field(gt=0,le=999999999999)]


class Opening(Input):
    opening: Amount | None = None
    previous: int | None = None


class Check(Input):
    shift_id: int
    version: int


class Closing(Check):
    counted: Amount
    reserve: Amount | None = None
    notes: str = Field(default="",max_length=250)


class Correction(Check):
    opening: Amount
    reason: str = Field(min_length=3,max_length=150)


class Movement(Check):
    amount: Positive
    reason: str = Field(min_length=3,max_length=150)
    kind: Literal["Ingreso","Retiro","Gasto"]


class Client(Input):
    name: str = Field(min_length=2,max_length=80)
    phone: str = Field(default="",max_length=25)
    ceiling: Amount
    due: int = Field(ge=1,le=31)


class Collection(Check):
    amount: Positive
    method: Literal["Efectivo","Tarjeta","Transferencia"]
