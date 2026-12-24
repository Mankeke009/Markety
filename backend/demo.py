"""Catálogo ficticio reservado al perfil demo_minimarket."""
from alembic import command
from alembic.config import Config
from sqlalchemy import select
from .db import Session, profile, Store
from .commerce.modelos import Product, Customer
from .commerce.inventario import move

GROUPS = [
 ("Bebidas", "Cola,Cola sin azúcar,Bebida naranja,Limonada,Agua mineral,Agua sin gas,Jugo de manzana,Jugo de durazno,Tónica,Té helado",("350 ml","1 L","1,5 L")),
 ("Abarrotes", "Arroz,Harina,Azúcar,Lentejas,Porotos,Garbanzos,Fideos,Avena,Sal,Sémola",("250 g","500 g","1 kg")),
 ("Lácteos", "Leche entera,Leche descremada,Leche sin lactosa,Yogur de frutilla,Yogur natural",("200 ml","500 ml","1 L")),
 ("Snacks y dulces", "Papas fritas,Maní salado,Palitos de queso,Ramitas,Cabritas,Chocolate de leche,Galletas de limón,Galletas de vainilla,Caramelos,Gomitas",("50 g","100 g","150 g")),
 ("Panadería", "Pan de molde,Pan integral,Hallulla,Marraqueta,Pan pita",("250 g","500 g","750 g")),
 ("Congelados", "Hamburguesas,Papas congeladas,Choclo congelado,Arvejas,Frutillas congeladas",("250 g","500 g","750 g")),
 ("Aseo", "Lavalozas,Detergente líquido,Jabón líquido,Champú,Suavizante",("250 ml","500 ml","1 L"))
]
WEIGHTED = [
    ("Manzana roja", "Frutas", 1490), ("Plátano", "Frutas", 1290),
    ("Naranja", "Frutas", 990), ("Pera", "Frutas", 1590),
    ("Tomate", "Verduras", 1390), ("Papa", "Verduras", 890),
    ("Cebolla", "Verduras", 1090), ("Zanahoria", "Verduras", 990),
    ("Marraqueta a granel", "Panadería", 1990), ("Hallulla a granel", "Panadería", 2190),
]


def catalog():
    index = 0
    for category, names, sizes in GROUPS:
        for name in names.split(","):
            for size in sizes:
                index += 1

                yield index, f"{name} {size}", category, "unit", 490 + index % 17 * 100, 1 + index % 30
    for index, (name, category, price) in enumerate(WEIGHTED, 151):
        yield index, name, category, "kg", price, (5 + index % 10) * 1000


def prepare():
    if profile!="demo_minimarket":
        raise SystemExit("Usa demo.cmd. No se cargan ejemplos en perfiles reales.")
    command.upgrade(Config("alembic.ini"),"head")
    with Session.begin() as db:
        existing = {p.code: p for p in db.scalars(select(Product))}
        fresh = not existing and not db.get(Store, 1)
        for index, name, category, unit, price, stock in catalog():
            code = f"{index:05}"
            item = existing.get(code)
            if item:
                if item.name == name and item.unit == unit and item.category is None:
                    item.category = category
                continue
            item = Product(name=name, code=code, category=category, unit=unit, price=price,
                           cost=price*7//10, stock=0)
            db.add(item)
            db.flush()
            move(db, item, stock, "Stock de demostración", "Demo")
        if fresh:
            for name in ("Andrea Demo", "José Demo", "Daniela Demo"):
                db.add(Customer(name=name, phone="", ceiling=50000, balance=0, enabled=True, due=30))


if __name__=="__main__":
    prepare()
