from uuid import uuid4


def verificar(c, post):
    def agenda():
        return c.get("/api/proveedores").json()
    def caja():
        return c.get("/api/register?detail=true").json()
    def stock():
        return next(p["stock"] for p in c.get("/api/products").json() if p["id"]==1)
    hoy=agenda()["hoy"]
    uid=post("proveedores",dict(nombre="Distribuidora"))["id"]
    def nueva(tipo):
        return "proveedores/agenda/"+str(post("proveedores/agenda",dict(
            proveedor=uid,tipo=tipo,fecha=hoy,monto=700,intervalo=7))["id"])
    pago=nueva("Pago")
    anterior=caja()
    abono=dict(version=1,accion="Abonar",monto=200,caja=True,
               shift_id=anterior["id"],version_caja=anterior["version"])
    post(pago,{**abono,"medio":"Tarjeta"},409)
    post(pago,abono)
    post(pago,abono,409)
    assert caja()["report"]["expected"]==anterior["report"]["expected"]-200
    post(pago,dict(version=2,accion="Abonar",monto=501),409)
    post(pago,dict(version=2,accion="Abonar",monto=500,medio="Transferencia"))
    assert caja()["report"]["expected"]==anterior["report"]["expected"]-200
    assert any(t["proveedor"]==uid and t["tipo"]=="Pago" and t["fecha"]>hoy for t in agenda()["agenda"])
    entrega=nueva("Entrega")
    original=stock()
    recepcion=dict(version=1,accion="Recibida",recepcion=dict(token=str(uuid4()),kind="Recepción",
                   day=hoy,lines=[dict(id=1,unit="unit",ordered=4,quantity=2)]))
    assert post(entrega,recepcion)["estado"]=="Incompleta"
    post(entrega,recepcion,409)
    assert stock()==original+2
    negocio=c.get("/api/state").json()["business"]
    oculto={**negocio,"modules":[m for m in negocio["modules"] if m!="proveedores"]}
    assert c.put("/api/business",json=oculto).status_code==200
    assert c.get("/api/proveedores").status_code==403
    assert c.get("/api/proveedores/entregas").status_code==403
    assert stock()==original+2
    assert c.put("/api/business",json=negocio).status_code==200
    assert any(p["id"]==uid for p in agenda()["proveedores"])
    print("Proveedores, pagos, entregas, recurrencia y permisos OK")
