"""Catálogo ficticio reservado al perfil demo_minimarket."""
from alembic import command
from alembic.config import Config
from sqlalchemy import select
from .db import Session, profile, Store
from .commerce.models import Product, Customer
from .commerce.inventory import move

GROUPS = [
 ("Cola,Cola sin azúcar,Bebida naranja,Limonada,Agua mineral,Agua sin gas,Jugo de manzana,Jugo de durazno,Tónica,Té helado",("350 ml","1 L","1,5 L")),
 ("Arroz,Harina,Azúcar,Lentejas,Porotos,Garbanzos,Fideos,Avena,Sal,Sémola",("250 g","500 g","1 kg")),
 ("Leche entera,Leche descremada,Leche sin lactosa,Yogur de frutilla,Yogur natural",("200 ml","500 ml","1 L")),
 ("Papas fritas,Maní salado,Palitos de queso,Ramitas,Cabritas,Chocolate de leche,Galletas de limón,Galletas de vainilla,Caramelos,Gomitas",("50 g","100 g","150 g")),
 ("Pan de molde,Pan integral,Hallulla,Marraqueta,Pan pita,Hamburguesas,Papas congeladas,Choclo congelado,Arvejas,Frutillas congeladas",("250 g","500 g","750 g")),
 ("Lavalozas,Detergente líquido,Jabón líquido,Champú,Suavizante",("250 ml","500 ml","1 L"))
]


def prepare():
    if profile!="demo_minimarket":
        raise SystemExit("Usa demo.cmd. No se cargan ejemplos en perfiles reales.")
    command.upgrade(Config("alembic.ini"),"head")
    with Session.begin() as db:
        if db.get(Store,1) or db.scalar(select(Product.id).limit(1)):
            return
        index=0
        for names,sizes in GROUPS:
            for name in names.split(","):
                for size in sizes:
                    index+=1
                    price=490+(index%17)*100
                    item=Product(name=f"{name} {size}",code=f"{index:05}",price=price,
                                 cost=price*7//10,stock=0,minimum=3)
                    db.add(item)
                    db.flush()
                    move(db,item,1+index%30,"Stock de demostración","Demo")
        for name in ("Andrea Demo","José Demo","Daniela Demo"):
            db.add(Customer(name=name,phone="",ceiling=50000,balance=0,enabled=True,due=30))
        assert index==150


if __name__=="__main__":
    prepare()
