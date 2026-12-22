from sqlalchemy.orm import Session

from .common import Conflict, now
from .models import Product, Movement


def product(db: Session, item_id: int) -> Product:
    item = db.get(Product, item_id)
    if not item:
        raise Conflict("El producto ya no está disponible.")
    return item


def move(db: Session, item: Product, delta: int, reason: str, actor: str):
    if not delta:
        raise Conflict("Ingresa una cantidad distinta de cero.")
    if item.stock + delta < 0:
        unit="g" if item.unit=="kg" else "uds."
        raise Conflict(f"Stock insuficiente para {item.name}. Disponible {item.stock} {unit}.")
    item.stock += delta
    db.add(Movement(product_id=item.id, delta=delta, balance=item.stock,
                    reason=reason, actor=actor, created=now()))
