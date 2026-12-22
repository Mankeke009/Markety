from fastapi import APIRouter, Request
from sqlalchemy import select
from ..commerce.contracts import NewItem, Item, Adjustment
from ..commerce.models import Product, Movement
from ..commerce.common import Conflict
from ..commerce.inventory import move, product
from .transactions import transaction

router = APIRouter(prefix="/api")


@router.get("/products")
def products(request: Request, pos: bool = False):
    with transaction(request,"ventas" if pos else "inventario",admin=False) as (db,user):
        fields=[Product.id,Product.code,Product.name,Product.price,Product.stock,Product.minimum,Product.unit]
        if user.role=="admin":
            fields.append(Product.cost)
        return [dict(row) for row in db.execute(select(*fields).order_by(Product.name)).mappings()]


def unique(db, code, current=None):
    found = db.scalar(select(Product.id).where(Product.code==code))
    if found and found != current:
        raise Conflict("El código ya pertenece a otro producto.")


@router.post("/products")
def create(data: NewItem, request: Request):
    with transaction(request,"inventario",write=True) as (db,user):
        unique(db,data.code)
        item = Product(**data.model_dump(exclude={"stock"}),stock=0)
        db.add(item)
        db.flush()
        if data.stock:
            move(db,item,data.stock,"Stock inicial",user.username)
        return {"id":item.id}


@router.post("/products/{uid}")
def edit(uid: int, data: Item, request: Request):
    with transaction(request,"inventario",write=True) as (db,_):
        unique(db,data.code,uid)
        item = product(db,uid)
        item.code,item.name,item.price = data.code,data.name,data.price
        for key in ("cost","minimum"):
            if key in data.model_fields_set:
                setattr(item,key,getattr(data,key))
        return {"id":uid}


@router.post("/products/{uid}/stock")
def adjust(uid: int, data: Adjustment, request: Request):
    with transaction(request,"inventario",write=True) as (db,user):
        move(db,product(db,uid),data.delta,data.reason,user.username)
        return {"ok":True}


@router.get("/movements")
def movements(request: Request):
    with transaction(request,"inventario") as (db,_):
        query = select(Movement.id,Product.name,Product.unit,Movement.delta,Movement.balance,Movement.reason,
                       Movement.actor,Movement.created).join(Product).order_by(Movement.id.desc()).limit(50)
        return [dict(row) for row in db.execute(query).mappings()]
