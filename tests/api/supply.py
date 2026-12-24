from uuid import uuid4


def verify_supply(c, post):
    def products():
        return {p["id"]:p for p in c.get("/api/products").json()}
    day=c.get("/api/state").json()["date"]
    post("products",dict(name="Sin límite",code="inv1",price=100,stock=1,minimum=4,maximum=3),422)
    post("stock-limits",dict(minimum=4,maximum=3),409)
    post("stock-limits",dict(minimum=5,maximum=40))
    assert products()[1]["minimum"]==5
    assert products()[2]["maximum"]==40000
    assert any(p["name"]=="Manzanas" for p in c.get("/api/reports").json()["low"])
    uid=post("products",dict(name="Prueba kg",code="inv1",unit="kg",price=1000,stock=0))["id"]
    assert products()[uid]["minimum"]==5000 and products()[uid]["maximum"]==40000
    post("stock-limits",dict(minimum=3,maximum=20))
    assert products()[uid]["minimum"]==3000 and products()[uid]["maximum"]==20000
    line=dict(id=uid,unit="kg",quantity=1500,ordered=2000,expires=day,cost=500)
    data=dict(kind="Recepción",day=day,token=str(uuid4()),supplier="Prueba",lines=[line])
    post("supply",{**data,"lines":[line,dict(id=1,unit="unit",quantity=5,ordered=2)]},409)
    assert products()[uid]["stock"]==0
    result=post("supply",data)
    assert post("supply",data)==result
    assert products()[uid]["stock"]==1500 and products()[uid]["expires"]==day
    order=dict(shift_id=3,method="Efectivo",paid=1500,discount=0,token=str(uuid4()),
               lines=[dict(id=uid,unit="kg",quantity=1500,price=1000)])
    sale=post("sales",order)
    assert not products()[uid]["expires"]
    post("sales/"+str(sale["id"])+"/void",dict(reason="Prueba"))
    assert products()[uid]["expires"]==day
    loss=dict(kind="Merma",day=day,token=str(uuid4()),reason="Daño",
              lines=[dict(id=uid,unit="kg",quantity=1501)])
    post("supply",loss,409)
    assert products()[uid]["stock"]==1500
    loss["lines"][0]["quantity"]=500
    post("supply",loss)
    assert products()[uid]["stock"]==1000
    assert c.get("/api/supply").json()[0]["lines"][0]["amount"]==250
    print("Recepción atómica, reintentos, merma, consumo y reversión por vencimiento OK")
