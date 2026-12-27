from uuid import uuid4


def verificar(c, post, shift, admin):
    # El primer paquete ahorra $36. Los siguientes pierden dinero o son imposibles.
    from backend.commerce.ofertas import paquetes
    filas = [dict(id=i,quantity=q,precio=v,importe=q*v,ofertas=[])
             for i,(q,v) in enumerate(zip([3,14,10,14,1],[659,33,554,947,834]))]
    antes = sum(f["importe"] for f in filas)
    paquetes(filas,dict(nombre="Mixta",cantidad=4,repetir=False,valor=2958))
    assert antes-sum(f["importe"] for f in filas)==36
    obj = dict(metodo="margen", porcentaje=30, redondeo=50)
    post("precios", {**obj,"porcentaje":100},422)
    post("precios",obj)
    ids = [post("products",dict(name="Bebida "+k,code="mix"+k,price=1300,cost=700,
            pricing=obj,stock=12,category="Bebidas"))["id"] for k in "AB"]
    post("logout",{})
    post("precios",obj,403)
    assert c.get("/api/precios").status_code==403
    plan=dict(nombre="Dos bebidas",tipo="cantidad",productos=ids,valor=2000,cantidad=2)
    post("ofertas",{**plan,"valor":1000},409)
    uid=post("ofertas",plan)["id"]
    post("ofertas",plan,409)
    lines=[dict(id=i,price=1300,quantity=n) for i,n in zip(ids,[3,1])]
    def ahorro():
        return post("cotizar",dict(lines=lines))["ahorro"]
    assert ahorro()==1200
    post(f"ofertas/{uid}",{**plan,"version":1,"repetir":False})
    assert ahorro()==600
    individual=dict(nombre="Individual",tipo="porcentaje",valor=10,productos=[ids[0]])
    post("ofertas",individual)
    assert ahorro()==860
    venta=dict(lines=lines,token=str(uuid4()),method="Efectivo",discount=0,paid=5000,shift_id=shift)
    post("sales",venta,409)
    ticket=post("sales",{**venta,"ahorro":860})
    assert ticket["total"]==4340 and ticket["change"]==660
    assert sum(l["amount"] for l in ticket["lines"])==4340
    assert all(l["ofertas"] for l in ticket["lines"])
    def stock():
        return [p["stock"] for p in c.get("/api/products").json() if p["id"] in ids]
    assert stock()==[9,11]
    post("login",admin)
    post(f"sales/{ticket['id']}/void",{"reason":"Prueba de oferta"})
    assert stock()==[12,12]
    post(f"products/{ids[0]}",dict(name="Bebida A",price=1300,cost=1200,code="mixA"),409)
    post("ofertas",dict(nombre="Precio fijo",tipo="precio",productos=ids,valor=600))
    assert ahorro()==2800
    print("Precios, autorización, ofertas mixtas, mejor ahorro y reversión OK")
