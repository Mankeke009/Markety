from fastapi import Request
from fastapi.responses import JSONResponse

hosts = {"127.0.0.1:8765", "127.0.0.1:5173"}


async def local(request: Request, call_next):
    host = request.headers.get("host")
    if host not in hosts or request.headers.get("origin", "http://"+host) != "http://"+host:
        return JSONResponse({"detail":"Origen no permitido"},403)
    if request.method != "GET" and request.headers.get("x-pos") != "local":
        return JSONResponse({"detail":"Solicitud inválida"},403)
    if not request.headers.get("content-length","0").isdigit() or int(request.headers.get("content-length","0"))>350000 or "transfer-encoding" in request.headers:
        return JSONResponse({"detail":"Solicitud demasiado grande"},413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


async def invalid(request, exc):
    if request.url.path.startswith("/api/proveedores"):
        return JSONResponse({"detail":"Revisa los datos del proveedor, fecha, cantidades y montos."},422)
    if request.url.path == "/api/stock-limits":
        return JSONResponse({"detail":"Usa límites enteros entre 0 y 9999, con máximo positivo."},422)
    if request.url.path == "/api/supply":
        return JSONResponse({"detail":"Revisa proveedor, productos, cantidades y costos en pesos enteros."},422)
    if request.url.path == "/api/sales" and any("note" in e["loc"] for e in exc.errors()):
        return JSONResponse({"detail":"La nota debe ser texto de hasta 500 caracteres."},422)
    if request.url.path.startswith(("/api/register","/api/customers","/api/reports")):
        return JSONResponse({"detail":"Revisa los campos obligatorios, fechas y montos en pesos enteros."},422)
    messages = {
        "name":"Escribe entre 2 y 60 caracteres para el nombre comercial.",
        "rut":"Revisa el formato y el dígito verificador del RUT.",
        "logo":"Usa PNG o JPEG de hasta 1024 px y 210 KB.",
        "email":"Escribe un correo válido, como contacto@ejemplo.cl.",
        "phone":"Revisa el teléfono. Usa números, +, espacios, paréntesis o guiones.",
        "tax":"Ingresa un porcentaje entero entre 0 y 100.",
        "username":"Usa entre 3 y 32 letras sin tildes, números, puntos o guiones. Sin espacios.",
        "password":"Usa de 12 a 128 caracteres." if request.url.path == "/api/users" else "Usa un PIN de 4 a 128 dígitos o una contraseña de 12 a 128 caracteres.",
    }
    fields = {}
    for error in exc.errors():
        for key in error["loc"]:
            if key in messages:
                fields[key] = messages[key]
                break
    if request.url.path.startswith(("/api/products","/api/sales")):
        return JSONResponse({"detail":"Revisa el código, nombre, cantidades enteras, precios y motivo de la operación."},422)
    return JSONResponse({"detail":"Revisa los campos indicados.", "fields":fields},422)

async def unavailable(request, exc):
    return JSONResponse({"detail":"Base de datos no disponible. Vuelve a intentarlo."},503)
