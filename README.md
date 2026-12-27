# Markety · Punto de venta local para Windows

Desde PowerShell, ejecuta `.\iniciar.cmd` para tu negocio, `.\demo.cmd` para la demostración con datos ficticios. Inicio y demo comparten el puerto 8765. No cambies de perfil con ventas pendientes.

## Caja, precios y ofertas · revisión 010

Los formularios de utilidad y ofertas comparten la altura de los campos en [formularios.css](frontend/src/estilos/formularios.css). El botón «Usar sugerido» aplica el precio ideal al campo editable.

La apertura y el cierre muestran un resumen antes de guardar. Escape o Cancelar conservan la jornada. Ejecuta el lanzador con el perfil correcto después de respaldar la base para aplicar la migración.

En Configuración → Precios y utilidad, administración define el objetivo inicial (30 % sobre costo), el método y el redondeo hacia arriba. Para un costo de $1.000 y 30 %, el precio ideal es $1.300 sobre costo o $1.429 sobre venta. En Inventario se puede personalizar el objetivo y usar el sugerido o escribir el precio final. Cambiar el objetivo no reemplaza precios existentes.

En Inventario → Ofertas, caja y administración pueden crear, editar y desactivar promociones. Sin costo registrado o con precio inferior al costo se requiere modo administrador. Para grupos se compara el precio promedio con cada costo. Si un nuevo costo o precio genera o aumenta una pérdida, primero desactiva la oferta y luego revísala en modo administrador. Las fechas son inclusivas según Santiago. Las promociones por cantidad admiten productos por unidad y pueden exigir referencias distintas. No se admiten dos grupos simultáneos con un producto común. Los artículos sobrantes reciben la mejor oferta individual vigente. No se combina descuento manual con ofertas aplicadas.

| Función | Interfaz | Servidor |
|---|---|---|
| Precios | [Calculadora.tsx](frontend/src/modulos/precios/Calculadora.tsx) | [Objetivo](backend/domain.py) |
| Promociones | [Ofertas.tsx](frontend/src/modulos/ofertas/Ofertas.tsx) | [Rutas](backend/routes/ofertas.py) y [cálculo](backend/commerce/ofertas.py) |

El cobro vuelve a calcular los descuentos en la transacción. Los importes netos se distribuyen en pesos enteros entre las líneas, se guardan en el comprobante y se usan en informes por categoría. El costo histórico se mantiene para estimar la utilidad.

## Acceso local

El registro se completa una sola vez por perfil. Guarda un PIN administrativo de 4 a 128 dígitos o una contraseña de 12 a 128 caracteres. Después se abre la caja directamente. Las operaciones sin identificación quedan a nombre de **Caja local**. Cualquier persona con acceso al equipo puede vender y operar la caja.

Pulsa **Modo administrador** para editar productos, ajustar stock o entrar en Configuración. Pulsa **Bloquear administración** al terminar. El permiso no vence por tiempo. Al recargar, abrir otra pestaña o reiniciar el servidor, se vuelve al modo venta. En Configuración puedes cambiar la contraseña indicando la actual.

## Proveedores en modo venta

Caja y administración comparten la fila de [ListaAgenda.tsx](frontend/src/modulos/proveedores/ListaAgenda.tsx) y los estilos de [proveedores.css](frontend/src/modulos/proveedores/proveedores.css). Caja muestra solo el detalle y el estado de cada entrega.

En Proveedores puedes consultar las entregas pendientes de hoy, atrasadas y próximas. Actualizar vuelve a consultar la agenda local. El administrador programa las entregas y gestiona pagos. El texto de Mercadería esperada es visible en caja. La vista de consulta está en [EntregasCaja.tsx](frontend/src/modulos/proveedores/EntregasCaja.tsx).

## Dónde cambiar cada pestaña

Pulsa **Ctrl+P** en VS Code y escribe el nombre del archivo. Cada pantalla está en [frontend/src/modulos](frontend/src/modulos/) junto a sus estilos específicos. El servidor separa las [rutas HTTP](backend/routes/) de las [reglas comerciales](backend/commerce/).

| Pantalla | Interfaz | Servidor |
|---|---|---|
| Menú, orden, permisos visibles | [navegacion.ts](frontend/src/app/navegacion.ts) y [EspacioTrabajo.tsx](frontend/src/app/EspacioTrabajo.tsx) | [security.py](backend/security.py) |
| Acceso y registro | [acceso](frontend/src/modulos/acceso/) | [acceso.py](backend/routes/acceso.py) |
| Punto de venta | [PuntoVenta.tsx](frontend/src/modulos/pos/PuntoVenta.tsx) | [ventas.py](backend/commerce/ventas.py) |
| Inventario y límites | [inventario](frontend/src/modulos/inventario/) | [inventario.py](backend/commerce/inventario.py) |
| Recepción, mermas e historial | [Recepciones.tsx](frontend/src/modulos/inventario/Recepciones.tsx) | [recepciones.py](backend/commerce/recepciones.py) |
| Caja y cierres | [Caja.tsx](frontend/src/modulos/caja/Caja.tsx) | [caja.py](backend/commerce/caja.py) |
| Clientes y fiados | [clientes](frontend/src/modulos/clientes/) | [clientes.py](backend/routes/clientes.py) |
| Informes y gráficos | [informes](frontend/src/modulos/informes/) | [informes.py](backend/routes/informes.py) |
| Usuarios | [Usuarios.tsx](frontend/src/modulos/usuarios/Usuarios.tsx) | [usuarios.py](backend/routes/usuarios.py) |
| Proveedores | [proveedores](frontend/src/modulos/proveedores/) | [proveedores.py](backend/commerce/proveedores.py) |
| Configuración y colores | [configuracion](frontend/src/modulos/configuracion/) | [configuracion.py](backend/routes/configuracion.py) |

En [pos](frontend/src/modulos/pos/), busca **carrito** para cantidades, peso y pestañas, **catalogo** para el lector, **cobro** para pagos y notas y **comprobantes** para impresión. Los comprobantes internos no son boletas del SII.

[compartido](frontend/src/compartido/) contiene la API, controles y formatos. [estilos](frontend/src/estilos/) reúne estilos comunes. [main.py](backend/main.py) conecta las rutas, [db.py](backend/db.py) selecciona la base, [modelos.py](backend/commerce/modelos.py) define las tablas y [versions](backend/migrations/versions/) contiene las migraciones.

## Cambios de la revisión 009

PIN administrativo desde 4 dígitos. En Editar puedes escribir un tipo o elegir uno existente y cambiar la unidad indicando el stock real. Revisa el precio y costo por nueva unidad. Para productos por kilo, deja el stock vacío para vender sin controlar existencias. Cero significa agotado. Puedes cambiar el control en Editar. Los movimientos conservan su unidad original. Para anular una venta anterior debes restablecer su unidad. Los lotes con saldo impiden el cambio.

## Logo del negocio

En el registro o en Configuración puedes seleccionar un PNG o JPEG de hasta 1 MB, incluso si supera los 1024 px. Ajusta el zoom y arrastra la imagen o usa las flechas. Solo se guarda el recorte cuadrado optimizado al confirmar el formulario. Cancelar conserva el logo anterior.

## Cambios de acceso e inventario · 24/12/2026

Acceso directo, administración temporal y formularios de edición y ajuste sobre el listado. Se retiró el acceso directo de registro de prueba. Sin cambios de esquema.

## Cambios de la revisión 008

Proveedores está activo por defecto para administradores. Se puede ocultar en Configuración sin borrar información. El resumen muestra entregas y pagos de hoy, atrasos y próximas fechas. Solo el nombre es obligatorio para crear la ficha. Los avisos del POS se activan aparte.

Entrega y pago se programan de forma independiente. Al resolver una entrega o completar un pago recurrente se programa el siguiente según el intervalo en días. Cancelar detiene la repetición. Recibir con inventario registra las cantidades reales. Los abonos solo afectan al efectivo cuando eliges descontarlos de caja. Se anotan como retiros para evitar duplicar gastos. Inventario admite recepciones manuales sin ficha previa.

## Usar esta carpeta

Abre iniciar.cmd y conserva abierta la consola del servicio. La primera vez registra el negocio y el administrador. Si el navegador no abre, visita http://127.0.0.1:8765. Detén el servicio con Ctrl+C. Completa el alta en un equipo de confianza antes de dejarlo disponible. El primer usuario local que la complete se convierte en administrador.

Selecciona un perfil desde CMD antes de arrancar. Detén la instancia anterior primero. Usa nombres distintos en minúsculas ASCII con números, guiones o guiones bajos, máximo 40 caracteres. Evita nombres de dispositivos de Windows. Cada perfil tiene su propia base en data. El predeterminado es principal.

    set POS_PROFILE=almacen_sur
    iniciar.cmd

## Instalación limpia para desarrollo

Referencia probada en Windows x64 compilación 26200 con Python 3.13.5, Node 22.22.0, npm, MinGit 2.53 y Brave. Usa revisiones de seguridad mantenidas y repite las pruebas antes de distribuir. No se ha verificado compatibilidad con Windows antiguos.

Instala Python 3.13 x64, Node 22 x64 (22.12 o posterior), Git y un navegador moderno. Desde CMD en la raíz, con internet únicamente para obtener paquetes, ejecuta

    python -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    npm.cmd --prefix frontend ci
    npm.cmd --prefix frontend run build
    iniciar.cmd

En esta copia env.cmd incorpora las herramientas portátiles de .tools y el entorno virtual al PATH de CMD. No copies .venv a otro equipo. Con dist compilado y Python instalado el servicio no requiere Node ni internet. Los scripts aplican migraciones al iniciar. Para trabajar con recarga del frontend abre backend.cmd y frontend.cmd en dos consolas y visita http://127.0.0.1:5173. Recompila tras cambiar el frontend.

## Respaldo y recuperación

Detén el servicio. En CMD selecciona el perfil que quieres copiar. Guarda el archivo resultante en un medio protegido y separado. Los archivos contienen información privada y hashes sin cifrado de disco incorporado. Restaura solo copias propias de confianza de las revisiones 001 a 008.

    call env.cmd
    set POS_PROFILE=principal
    python -m backend.backup
    set POS_PROFILE=recuperado
    python -m backend.backup --restaurar "backups\NOMBRE_DE_LA_COPIA.sqlite"
    iniciar.cmd

Sustituye el nombre de ejemplo por el archivo generado. El destino debe ser nuevo. Comprueba la cuenta y los datos antes de adoptar el nuevo perfil. Conserva el original.

## Pruebas

Con ambos servidores detenidos, desde CMD ejecuta

    call env.cmd
    npm.cmd --prefix frontend run build
    python tests\integration\startup.py
    python tests\integration\registration.py
    python tests\check.py
    python tests\integration\recovery.py
    python -m alembic check

check.py usa Brave desde Program Files. Define POS_BROWSER con la ruta a otro Chromium si procede. Las pruebas crean perfiles aleatorios test- y start- en data, ignorados por Git. startup.py cierra los procesos que inicia.
