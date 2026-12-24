from datetime import datetime
from zoneinfo import ZoneInfo
from sqlalchemy import select
from .modelos import Shift, CashEvent, Sale, Customer
from .comun import Conflict, now
from .categorias import accumulate

ZONE = ZoneInfo("America/Santiago")
METHODS = ("Efectivo","Tarjeta","Transferencia","Fiado")


def latest(db):
    return db.scalar(select(Shift).order_by(Shift.id.desc()).limit(1))


def require_open(db, shift_id):
    shift = latest(db)
    if not shift or not shift.active or shift.id != shift_id:
        raise Conflict("La caja cambió o está cerrada. Actualiza la página y revisa la jornada.")
    return shift


def event(db, shift, user, kind, data, customer_id=None):
    db.add(CashEvent(shift_id=shift.id, kind=kind, actor=user.username,
                     created=now(), data=data, customer_id=customer_id))


def change_balance(db, shift, user, customer_id, delta, kind, **details):
    client = db.get(Customer,customer_id) if customer_id else None
    if not client:
        raise Conflict("Selecciona un cliente registrado.")
    if delta > 0 and (not client.enabled or client.balance+delta > client.ceiling):
        raise Conflict("Fiado bloqueado o límite de crédito insuficiente.")
    if client.balance+delta < 0:
        raise Conflict("El monto supera la deuda vigente. Revisa los abonos.")
    client.balance += delta
    event(db,shift,user,kind,dict(amount=abs(delta),balance=client.balance,**details),client.id)
    return client.name


def add_time(buckets, created, total):
    local = datetime.fromisoformat(created).astimezone(ZONE)
    key = (local.weekday(), local.hour)
    row = buckets.setdefault(key, dict(day=key[0], hour=key[1], count=0, amount=0))
    row["count"] += 1
    row["amount"] += total


def summary(db, ids, opening=None, *, breakdown=False):
    totals = dict.fromkeys(METHODS,0)
    count=cost=missing=expenses=deposits=withdrawals=collections=cash_collections=0
    sellers, products = {}, {}
    times = {}
    categories = {}
    tickets = []
    for sale in db.scalars(select(Sale).where(Sale.shift_id.in_(ids)).order_by(Sale.id.desc())):
        if sale.void:
            continue
        r=sale.receipt
        accumulate(categories, r)
        if not breakdown:
            add_time(times, sale.created, r["total"])
        if breakdown:
            tickets.append(dict(id=sale.id,created=sale.created,cashier=sale.cashier,
                                payments=r["payments"],total=r["total"]))
        count+=1
        sellers[sale.cashier]=sellers.get(sale.cashier,0)+r["total"]
        for line in r["lines"]:
            key=(line["name"],line.get("unit","unit"))
            products[key]=products.get(key,0)+line["quantity"]
        for method,value in r["payments"].items():
            totals[method]+=value
        if sale.cost is None:
            missing+=1
        else:
            cost+=sale.cost
    for e in db.scalars(select(CashEvent).where(CashEvent.shift_id.in_(ids))):
        amount=e.data.get("amount",0)
        if e.kind=="Gasto": expenses+=amount
        if e.kind=="Ingreso": deposits+=amount
        if e.kind=="Retiro": withdrawals+=amount
        if e.kind=="Abono":
            collections+=amount
            if e.data["method"]=="Efectivo": cash_collections+=amount
    total=sum(totals.values())
    expected=None if opening is None else opening+totals["Efectivo"]+cash_collections+deposits-expenses-withdrawals
    return dict(total=total,count=count,payments=totals,expenses=expenses,deposits=deposits,
        withdrawals=withdrawals,collections=collections,cash_collections=cash_collections,
        expected=expected,missing=missing,cost=None if missing else cost,
        profit=None if missing else total-cost-expenses,sellers=sellers,
        **({} if breakdown else {"times": list(times.values())}),
        categories=list(categories.values()),
        tickets=tickets if breakdown else None,
        top=sorted([(name,n/1000 if unit=="kg" else n,unit)
                    for (name,unit),n in products.items()],key=lambda row:-row[1])[:10])


def public(report, user):
    if user.role=="admin":
        return with_times(report)
    result={k:v for k,v in report.items() if k not in ("profit","cost","missing","sellers","top","tickets","categories","times")}
    if report.get("tickets") is not None:
        result["tickets"]=[ticket for ticket in report["tickets"] if ticket["cashier"]==user.username]
        result["own_only"]=True
    return with_times(result)


def with_times(report):
    # Agrupar después de filtrar por cajero, también en cierres históricos.
    if report.get("tickets") is None:
        return report
    times = {}
    for ticket in report["tickets"]:
        add_time(times, ticket["created"], ticket["total"])
    return {**report, "times": list(times.values())}


def today():
    return datetime.now(ZONE).date()


def check(db,data):
    shift=require_open(db,data.shift_id)
    if shift.version!=data.version:
        raise Conflict("Hubo otro movimiento. Actualiza la jornada antes de continuar.")
    shift.version+=1
    return shift


def status(db,user,detail=False):
    shift=latest(db)
    if not shift:
        return dict(active=False,id=None)
    response=dict(id=shift.id,active=shift.active,opening=shift.opening,opened=shift.opened,
                  actor=shift.actor,day=shift.day,version=shift.version,previous_day=shift.day!=today().isoformat())
    if not shift.active:
        close=db.scalar(select(CashEvent).filter_by(shift_id=shift.id,kind="Cierre").order_by(CashEvent.id.desc()))
        response.update(reserve=close.data["reserve"],closed=close.created)
        if detail:
            response["close"]={**close.data,"report":public(close.data["report"],user)}
    if detail and shift.active:
        response["report"]=public(summary(db,[shift.id],shift.opening,breakdown=True),user)
    return response
