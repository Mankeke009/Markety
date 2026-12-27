from fastapi import APIRouter, Request
from sqlalchemy import select, func
from ..commerce.contratos import NewItem, EditItem, Adjustment, StockLimits
from ..commerce.modelos import Product, Movement, DatedStock
from ..commerce.ofertas import vigentes, estado, revisar_cambio
from ..commerce.caja import today
from ..commerce.modelos import Oferta
from ..commerce.comun import Conflict
from ..commerce.inventario import cambiar_unidad, move, product, limits, save_limits, threshold
from .transacciones import transaction

router = APIRouter(prefix="/api")


@router.get("/stock-limits")
def read_limits(request: Request):
    with transaction(request, "inventario") as (db, _):
        return limits(db)


@router.post("/stock-limits")
def update_limits(data: StockLimits, request: Request):
    with transaction(request, "inventario", write=True) as (db, _):
        save_limits(db, data)
        return data


@router.get("/products")
def products(request: Request, pos: bool = False):
    with transaction(request,"ventas" if pos else "inventario",admin=False) as (db,user):
        values = limits(db)
        fields = [Product.id, Product.code, Product.name, Product.price, Product.stock, Product.untracked,
                  Product.unit, Product.category, threshold(values.minimum).label("minimum"),
                  threshold(values.maximum).label("maximum")]
        if not pos:
            fields.append(select(func.min(DatedStock.expires)).where(
                DatedStock.product_id == Product.id, DatedStock.remaining > 0
            ).scalar_subquery().label("expires"))
        if user.role=="admin":
            fields.extend([Product.cost, Product.pricing])
        ids = {uid for plan in vigentes(db) for uid in plan["productos"]}
        return [dict(row,oferta=row["id"] in ids) for row in db.execute(select(*fields).order_by(Product.name)).mappings()]


def unique(db, code, current=None):
    found = db.scalar(select(Product.id).where(Product.code==code))
    if found and found != current:
        raise Conflict("El código ya pertenece a otro producto.")


@router.post("/products")
def create(data: NewItem, request: Request):
    with transaction(request,"inventario",write=True) as (db,user):
        unique(db,data.code)
        if data.untracked and (data.unit != "kg" or data.stock):
            raise Conflict("Solo se permite omitir el stock en productos por kilo sin saldo.")
        item = Product(**data.model_dump(exclude={"stock"}),stock=0)

        db.add(item)
        db.flush()
        if data.stock:
            move(db,item,data.stock,"Stock inicial",user.username)
        return {"id":item.id}


@router.post("/products/{uid}")
def edit(uid: int, data: EditItem, request: Request):
    with transaction(request,"inventario",write=True) as (db,user):
        unique(db,data.code,uid)
        item = product(db,uid)
        if data.unit and data.unit != item.unit:
            for oferta in db.scalars(select(Oferta)):
                if uid in oferta.datos["productos"] and estado(oferta.datos,today().isoformat()) in ("Activa","Programada"):
                    raise Conflict("Desactiva las ofertas vigentes o programadas antes de cambiar la unidad.")
        revisar_cambio(db,item,data.cost if "cost" in data.model_fields_set else item.cost,data.price)
        cambiar_unidad(db,item,data,user.username)
        if "pricing" in data.model_fields_set:
            item.pricing = data.pricing.model_dump() if data.pricing else None
        item.code,item.name,item.price = data.code,data.name,data.price
        for key in ("cost","category"):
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
        query = select(Movement.id,Product.name,Movement.unit,Movement.delta,Movement.balance,Movement.reason,
                       Movement.actor,Movement.created).join(Product).order_by(Movement.id.desc()).limit(50)
        return [dict(row) for row in db.execute(query).mappings()]
