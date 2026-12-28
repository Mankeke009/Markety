from uuid import uuid4
from backend.commerce.categorias import accumulate


def verify(c,user):
    groups = {}
    accumulate(groups, dict(subtotal=2500, total=2400, lines=[
        dict(price=1000, quantity=2),
        dict(amount=500, unit="kg", quantity=250, category="Frutas"),
    ]))
    assert groups["sin categoría"] == dict(name="Sin categoría", amount=1920, units=2, grams=0)
    assert groups["frutas"] == dict(name="Frutas", amount=480, units=0, grams=250)
    def post(route,body,status=200):
        response=c.post("/api/"+route,json=body)
        assert response.status_code==status,(route,response.status_code,response.text[:200])
        return response.json()

    def stock():
        return {p["id"]:p["stock"] for p in c.get("/api/products").json() if p["unit"]=="unit"}

    employee={**user,"username":"cajero1"}
    post("login",employee)
    assert c.get("/api/movil").status_code==403
    post("movil",{"accion":"enviar"},403)
    post("movil/panel",{"opciones":{}},403)
    item={"name":"Leche","code":"0002","price":990}
    post("products",{**item,"stock":1},403)
    assert c.get("/api/supply").status_code==403
    assert c.get("/api/proveedores").status_code==403
    entregas=c.get("/api/proveedores/entregas").json()["entregas"]
    assert len(entregas)==1 and entregas[0]["detalle"]=="12 bolsas de pan"
    assert set(entregas[0])=={"id","fecha","hora","detalle","proveedor"}
    post("stock-limits",dict(minimum=2,maximum=10),403)
    post("products/1",item,403)
    post("products/1/stock",{"delta":1,"reason":"Prueba"},403)
    post("users",employee,403)
    post("sales/1/void",{"reason":"Prueba"},403)
    assert c.get("/api/users").status_code==403
    assert c.put("/api/business",json={"name":"Local"}).status_code==403
    order={"shift_id":1,"token":str(uuid4()),"lines":[{"id":1,"quantity":1,"price":1200}],
           "paid":1200,"discount":0,"method":"Tarjeta"}
    post("sales",{**order,"discount":100,"paid":1100},409)
    post("sales",{**order,"note":"x"*501},422)
    post("login",user)
    post("products",{**item,"stock":1,"category":"x"*51},422)
    post("products",{**item,"stock":1})
    post("products",{**item,"stock":1},409)
    post("products/3/stock",{"delta":-2,"reason":"Merma"},409)
    post("sales/1/void",{"reason":"Duplicado"},409)
    post("sales",{**order,"lines":order["lines"]+[{"id":3,"quantity":2,"price":990}],"paid":3180},409)
    assert stock()=={1:5,3:1}
    sale=post("sales",order)
    assert post("sales",order)["id"]==sale["id"]
    assert stock()=={1:4,3:1}
    post("sales",{**order,"token":str(uuid4()),"method":"Transferencia","discount":100,"paid":1100})
    assert stock()=={1:3,3:1}
    def state():
        return c.get("/api/register?detail=true").json()
    def check():
        s=state()
        return {"shift_id":s["id"],"version":s["version"]}
    post("customers",dict(name="Cliente Prueba",phone="",ceiling=1500,due=30))
    post("sales",{**order,"method":"Fiado","customer_id":2,"token":str(uuid4())})
    post("sales",{**order,"method":"Fiado","customer_id":2,"token":str(uuid4())},409)
    abono={**check(),"amount":500,"method":"Efectivo"}
    post("customers/2/collect",abono)
    post("customers/2/collect",abono,409)
    post("sales",{**order,"method":"Mixto","customer_id":2,"token":str(uuid4()),
         "parts":{"Efectivo":600,"Fiado":600}})
    assert c.get("/api/customers").json()[0]["balance"]==1300
    post("register/move",{**check(),"reason":"Limpieza","amount":200,"kind":"Gasto"})
    post("products/1",dict(name="Pan",code="00123",price=1200,cost=999,category="Otra"))
    summary=state()["report"]
    assert summary["total"]==4700 and summary["expected"]==30900 and summary["profit"]==1700,summary
    assert summary["categories"] == [dict(name="Panadería",amount=4700,units=4,grams=0)]
    assert len(summary["tickets"])==4
    assert sum(t["payments"].get("Efectivo",0) for t in summary["tickets"])==600
    close=post("register/close",{**check(),"counted":30900,"reserve":30000})
    assert close["close"]["difference"]==0
    post("sales",{**order,"token":str(uuid4())},409)
    post("login",employee)
    assert "profit" not in state()["close"]["report"]
    assert "categories" not in state()["close"]["report"]
    assert state()["close"]["report"]["times"] == []
    assert "cost" not in c.get("/api/products").json()[0]
    post("register/reopen",check(),403)
    post("login",user)
    post("register/reopen",check())
    post("sales",{**order,"method":"Efectivo","token":str(uuid4())})
    closed=post("register/close",{**check(),"counted":32100})
    assert closed["close"]["difference"]==0
    report=c.get("/api/reports").json()["report"]
    assert report["total"]==5900==sum(row["amount"] for row in report["times"])
    assert report["tickets"] is None and sum(row["count"] for row in report["times"])==5
    closes=[e for e in c.get("/api/register/history").json() if e["kind"]=="Cierre"]
    assert [e["report"]["total"] for e in closes]==[5900,4700,2400]
    assert [len(e["report"]["tickets"]) for e in closes]==[5,4,1]
    assert closes[-1]["report"]["tickets"][0]["id"]==1
    post("register/open",{"previous":1,"opening":None})
    post("register/open",{"previous":1,"opening":100},409)
    assert state()["report"]["expected"] is None
    post("register/correct",{**check(),"opening":2000,"reason":"Fondo contado"})
    assert state()["report"]["expected"]==2000 and state()["report"]["profit"]==0
    post("register/close",{**check(),"counted":0})
    post("register/open",{"previous":2,"opening":0})
    assert state()["report"]["expected"]==0
    print("Fiado, abonos, pagos mixtos, costo histórico, cierres y resumen semanal OK")
    from tests.api.supply import verify_supply
    verify_supply(c,post)
    from tests.api.proveedores import verificar
    verificar(c,post)
    granel=post("products",dict(name="Granel",code="GR001",price=1200,unit="kg",stock=0,untracked=True))
    line=dict(id=granel["id"],price=1200,unit="kg",quantity=500)
    venta=post("sales",{**order,"shift_id":state()["id"],"token":str(uuid4()),"lines":[line],"paid":600})
    post(f"sales/{venta['id']}/void",{"reason":"Prueba de granel"})
    p=next(p for p in c.get("/api/products").json() if p["id"]==granel["id"])
    assert p["untracked"] and p["stock"]==0
    from tests.api.ofertas import verificar as ofertas
    ofertas(c,post,state()["id"],user)
    post("users/2/toggle",{})
    post("login",employee,401)
    post("login",user)
    print("Permisos, inventario, reversión, duplicados y 3 medios de pago OK")
