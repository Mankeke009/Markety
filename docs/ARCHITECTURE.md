# Arquitectura y viabilidad

## Matriz previa a la elección

Las candidaturas requieren ensayo. Una plataforma sin soporte debe permanecer aislada de internet y de redes administrativas. Nunca se ofrecerá la edición moderna degradando sus dependencias.

| Windows | Web moderna independiente | Web ligera | Nativo autónomo | Terminal LAN |
|---|---|---|---|---|
| XP SP3 x86 | Descartada | Motor obsoleto | Investigar Win32 x86 | Experimental |
| 7 SP1 x86/x64 | Descartada | Motor obsoleto | Investigar Win32 | Candidato |
| 8.1 x86/x64 | Python posible, navegador limitado | Riesgo del motor | Investigar Win32 | Candidato |
| 10 x86 | Verificar paquetes y soporte de edición | Evaluar memoria | Candidato | Candidato |
| 10 x64 | Candidato con mantenimiento vigente | Candidato | Candidato | Candidato |
| 11 x64 | Ensayo local en compilación 26200 | Sin ensayo separado | Solo sonda x86 | Sin ensayo |

[Python 3.13](https://docs.python.org/3.13/using/windows.html) parte de Windows 8.1. Esto no garantiza paquetes binarios ni un navegador seguro. [WebView2](https://learn.microsoft.com/microsoft-edge/webview2/) impone los requisitos del motor de Edge. Tauri queda aplazado. [Versiones de .NET Framework](https://learn.microsoft.com/en-us/dotnet/framework/install/on-windows-and-server) limita XP SP3 a 4.0.3. [Discusión técnica de SQLite sobre XP](https://sqlite.org/forum/forumpost/c42759da9d?t=c) obliga a verificar compilación, API y soporte de cada biblioteca elegida.

| Alternativa | Mantenimiento relativo | Decisión |
|---|---|---|
| React compilado y FastAPI local | Bajo, un servidor y navegador instalado | Base moderna provisional |
| HTML ligero renderizado por servidor | Medio, segunda vista y pruebas de motor | Medir si el navegador moderno domina la RAM |
| Win32 x86 y SQLite embebido | Alto, ABI, herramientas, bibliotecas, parches y controladores | Prioridad para locales con un único equipo antiguo |
| Cliente LAN nativo | Medio a alto, instalación de servidor, red, autenticación y fallos de enlace | Solo si existe otro equipo moderno |

No hay estimación monetaria sin inventario de equipos y mediciones. El cliente LAN requeriría API separada, red segmentada, canal autenticado, permisos mínimos y reintentos idempotentes. Nunca compartir el archivo SQLite por red. Si el sistema antiguo no admite las protecciones, descartar LAN. Sin servidor alternativo se debe resolver persistencia y autenticación en el propio equipo o recomendar renovación.

## Evidencia y criterios

La sonda C# de consola usa interoperabilidad nativa con winsqlite3.dll del anfitrión, sin navegador ni servidor. Ejecutada x86 sobre Windows x64 10.0.26200. Una muestra de memoria de trabajo dio 14.096 KiB tras confirmar una transacción. Python leyó 00123 y 1290 en poc/probe.db. No mide la aplicación completa, memoria pico, interfaz Win32 ni funcionamiento en XP. No distribuir esa DLL del sistema. La prueba de Brave usó 1024 × 768 con --disable-gpu en el mismo anfitrión. No acredita ausencia física de GPU.

Próximo ensayo con imágenes autorizadas y equipos físicos. Registrar por combinación arranque en frío y caliente, CPU en reposo, memoria privada y pico del conjunto de procesos, tamaño instalado y de descarga, latencia percentil 95 de lectura y guardado, paginación en HDD, recuperación ante cortes y restauración. Probar dos núcleos, 1 y 2 GB, sin aceleración y con escalado de pantalla. Comparar diez arranques y una hora de actividad. Rechazar pérdidas de datos, bloqueos, controles inaccesibles y dependencias sin mantenimiento de seguridad. Definir umbrales comerciales tras medir.

- Lector USB HID como teclado. Probar foco, sufijo Enter, ceros iniciales, distribución española y ráfagas. No convertir códigos en números.
- Térmicas 58 y 80 mm. Probar primero cola de Windows con controlador por arquitectura. Verificar ancho imprimible real, ñ, tildes, corte y desconexión. ESC/POS solo con manual del modelo y adaptador probado.
- USB directo y serial. Identificar controlador, puerto COM, baudios, paridad y control de flujo. Encapsular en adaptador local con tiempo límite y recuperación. No depender de WebUSB. No se han conectado periféricos.

## Diseño actual

React, TypeScript, Tailwind y Lucide se compilan con Vite. FastAPI sirve dist y /api en 127.0.0.1. En desarrollo Vite reenvía /api. Las rutas de interfaz usan fragmentos. La entrada es Punto de venta. El catálogo ficticio solo se carga en el perfil demo_minimarket. Inventario, ventas y cuentas ya funcionan. El resto de las rutas sigue en preparación. Consulta [el mapa de módulos](MODULOS.md). Ningún comprobante interno tiene validez tributaria por esta aplicación.

Cada proceso usa un perfil y un archivo SQLite. El identificador del perfil procede del entorno de arranque. SQLAlchemy maneja unidades de trabajo y Alembic el esquema. La configuración es un objeto JSON validado, con logo embebido para respaldarlo atómicamente. Los usuarios se almacenan por separado. La primera cuenta y el negocio se crean en la misma transacción. Guardar dinero en pesos enteros y marcas temporales futuras en UTC, con presentación en America/Santiago.

Las reglas de validación residen en domain.py. Para compartir reglas con LAN usar la API. Antes de implementar ventas autónomas antiguas, probar una biblioteca de dominio portable con ABI C y pruebas de contrato comunes desde Python y Win32. Compartir invariantes SQL y casos de prueba. No existe aún un núcleo nativo compartido.

## Límites de confianza

Una sesión activa por proceso. El usuario inicial conserva el rol admin y puede crear o desactivar cuentas employee. Cada ruta valida rol y módulo habilitado. El acceso diferencia usuario y contraseña inválidos, lo que permite identificar cuentas existentes. Revisar este comportamiento antes de habilitar una red. Argon2id, sesión opaca en memoria de ocho horas, cookie HttpOnly SameSite Strict, origen y host restringidos, cabecera de escritura y límite de intentos en memoria. Reiniciar invalida la sesión. HTTP exclusivamente local. Estas medidas no aíslan procesos maliciosos del mismo usuario. Los perfiles son separación lógica de archivos. Proteger carpeta y copias con permisos del sistema y cifrado de disco. No hay recuperación de contraseña ni cifrado propio de SQLite. Antes de comercializar se requiere endurecer el alta inicial, revisar dependencias, políticas de recuperación, auditoría y distribución firmada.

## Operaciones de caja en la edición web

La revisión 002 añade productos, movimientos y ventas. La transacción de escritura toma un bloqueo SQLite con BEGIN IMMEDIATE antes de leer stock. El servidor verifica precios, cantidades, descuento y pago. Cada venta conserva una instantánea del comprobante y una clave única para reintentos del mismo carrito. Anular exige motivo y conserva autor y fecha. Las ventas y ajustes quedan separados del panel de demostración. Un nuevo carrito recibe otra clave. Los pagos externos se confirman manualmente. El código del artículo es texto y conserva los ceros iniciales.

## Revisión 003

Cada venta nueva pertenece a una jornada persistente. La fecha comercial se toma en Santiago al abrir. El último registro de shifts determina la única jornada que se puede operar. La escritura serializada y la versión evitan usar un cierre o abono desactualizado. cash_events conserva instantáneas de cierres, reaperturas, gastos, ingresos, retiros, correcciones y movimientos de crédito. Los informes agregan ventas vigentes, no instantáneas de cierres.

El efectivo esperado suma fondo conocido, componente efectivo de ventas, abonos en efectivo e ingresos, menos retiros y gastos. El costo de cada venta se congela por separado del comprobante. La deuda de cada cliente y el inventario cambian en la misma transacción que la venta. Los permisos de caja y crédito son fijos por rol. No hay pasarela de cobro.

## Revisión 004

products.unit distingue unit y kg. Para kg la API usa gramos enteros en stock, mínimo, ajustes y cantidades. El precio y el costo corresponden a un kilo. Se redondea al peso más cercano por producto agrupado, con medio peso hacia arriba. La venta exige la misma unidad que el producto y la anulación devuelve la cantidad original. Las filas históricas sin unidad se leen como unidades.

Cada cierre guarda una lista de tickets vigentes con fecha, cajero, total y pagos separados. Así se conserva el detalle de cada cierre aunque la jornada se reabra. El servidor filtra los tickets por empleado. Los informes semanales incluyen agregados sin la lista de tickets.
