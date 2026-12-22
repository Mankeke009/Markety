# Markety · Punto de venta e inventario
hecho solo por Joaquín cornejo

Markety es una aplicación local para minimarkets en Chile. Permite vender por unidad o por peso, controlar el inventario, registrar fiados y cerrar la caja. Funciona sin internet una vez instalada. Cada negocio tiene su propia configuración y base de datos SQLite.

**Primera instalación** · Sigue la [guía de instalación](#instalación-limpia-para-desarrollo). Si ya tienes el proyecto instalado, abre PowerShell en la carpeta que contiene este archivo y elige un comando.

| Quiero… | Comando | Qué abre |
|---|---|---|
| Trabajar con mi negocio | [`.\iniciar.cmd`](iniciar.cmd) | El perfil seleccionado o `principal` por defecto |
| Probar ventas con productos de ejemplo | [`.\demo.cmd`](demo.cmd) | El perfil independiente `demo_minimarket` |
| Volver a probar el registro | [`.\registro.cmd`](registro.cmd) | Un perfil nuevo, sin borrar el negocio anterior |

El inicio normal y la demostración usan el mismo puerto. Detén uno con **Ctrl+C** antes de abrir el otro. Los comprobantes son internos y carecen de validez tributaria.

## Dónde editar cada función

Haz clic en los enlaces para abrir el código en GitHub. En VS Code puedes pulsar **Ctrl+P** y escribir el nombre del archivo.

| Función | Interfaz · React y TypeScript | Servidor · Python y FastAPI |
|---|---|---|
| Registro e inicio de sesión | [Acceso](frontend/src/modules/auth/Access.tsx) y [validaciones](frontend/src/modules/auth/validate.ts) | [Autenticación](backend/routes/auth.py) y [seguridad](backend/security.py) |
| Nombre, logo, colores y tema | [Configuración](frontend/src/modules/business/Settings.tsx) | [Negocio](backend/routes/business.py) |
| Punto de venta | [Pantalla principal](frontend/src/modules/pos/Pos.tsx) | [Rutas de venta](backend/routes/sales.py) y [reglas de cobro y anulación](backend/commerce/service.py) |
| Productos y stock | [Inventario](frontend/src/modules/inventory/Inventory.tsx) y [formulario](frontend/src/modules/inventory/ProductFields.tsx) | [Productos](backend/routes/inventory.py) y [movimientos](backend/commerce/inventory.py) |
| Apertura, cierre y reapertura | [Caja](frontend/src/modules/cash/Register.tsx) | [Rutas de caja](backend/routes/register.py) y [reglas de jornada](backend/commerce/register.py) |
| Fiados y abonos | [Clientes](frontend/src/modules/customers/Customers.tsx) | [Cuentas de clientes](backend/routes/customers.py) |
| Resumen semanal y gráficos | [Informes](frontend/src/modules/cash/Reports.tsx) y [gráficos](frontend/src/modules/cash/SalesChart.tsx) | [Consultas de informes](backend/routes/reports.py) |
| Empleados y permisos | [Usuarios](frontend/src/modules/users/Users.tsx) | [Gestión de usuarios](backend/routes/users.py) |

### Dentro del punto de venta

La carpeta [`frontend/src/modules/pos/`](frontend/src/modules/pos/) reúne las partes de la pantalla de venta.

- **Escáner y búsqueda** · [Picker.tsx](frontend/src/modules/pos/catalog/Picker.tsx) busca productos y [QuickEdit.tsx](frontend/src/modules/pos/catalog/QuickEdit.tsx) permite editarlos desde la venta.
- **Carrito** · [Cart.tsx](frontend/src/modules/pos/cart/Cart.tsx) muestra los artículos. [Weight.tsx](frontend/src/modules/pos/cart/Weight.tsx) recibe el peso. Para ajustar el tamaño del carrito, abre [basket.css](frontend/src/styles/basket.css).
- **Ventas simultáneas** · [SaleTabs.tsx](frontend/src/modules/pos/cart/SaleTabs.tsx) muestra las pestañas y [useSale.ts](frontend/src/modules/pos/cart/useSale.ts) gestiona el estado de la venta.
- **Cobro y notas** · [Payment.tsx](frontend/src/modules/pos/checkout/Payment.tsx) contiene los medios de pago, el descuento y la nota opcional.
- **Comprobantes** · [Receipt.tsx](frontend/src/modules/pos/receipts/Receipt.tsx) contiene el historial y la anulación. [Preview.tsx](frontend/src/modules/pos/receipts/Preview.tsx) y [tickets.css](frontend/src/styles/tickets.css) definen la vista previa y el formato de impresión.

## Carpetas del proyecto

| Carpeta | Contenido |
|---|---|
| [frontend/src/app](frontend/src/app/) | Menú, sesión y distribución de pantallas por rol |
| [frontend/src/modules](frontend/src/modules/) | Pantallas agrupadas por función |
| [frontend/src/shared](frontend/src/shared/) | Conexión con la API, controles reutilizables, moneda y unidades |
| [frontend/src/styles](frontend/src/styles/) | Estilos por sección y adaptación a pantallas pequeñas |
| [backend/routes](backend/routes/) | Solicitudes HTTP que recibe el servidor. Las rutas se registran en [main.py](backend/main.py) |
| [backend/commerce](backend/commerce/) | Reglas comerciales, validaciones y [modelos de datos](backend/commerce/models.py) |
| [backend/migrations](backend/migrations/) | Cambios de estructura de la base de datos con Alembic |
| [scripts/windows](scripts/windows/) | Implementación de los comandos de la raíz |
| [tests](tests/) | Pruebas de API, integración y navegador |
| [docs](docs/) | Manuales y decisiones técnicas |
| [poc](poc/) | Experimentos de compatibilidad con equipos antiguos |

### Archivos locales y privados

La conexión a SQLite se configura en [backend/db.py](backend/db.py). Cada perfil guarda su información en `data/<perfil>/pos.sqlite`. Por ejemplo, la caja principal usa `data/principal/pos.sqlite`. Las copias se guardan en `backups/` mediante [backend/backup.py](backend/backup.py).

**Mantén fuera de GitHub las bases de datos, los respaldos y los secretos.** El archivo [.gitignore](.gitignore) excluye esas carpetas y archivos, además de las herramientas y dependencias locales. Edita el código en `frontend/src/`. La compilación vuelve a generar `frontend/dist/`.

## Documentación

[Guía de uso](docs/USO.md) · [Mapa detallado del código](docs/MODULOS.md) · [Arquitectura y compatibilidad](docs/ARCHITECTURE.md) · [Plan de desarrollo](docs/ROADMAP.md) · [Registro de cambios](docs/CHANGELOG.md)

## Usar esta carpeta

Abre iniciar.cmd y conserva abierta la consola del servicio. La primera vez registra el negocio y el administrador. Si el navegador no abre, visita http://127.0.0.1:8765. Detén el servicio con Ctrl+C. Completa el alta en un equipo de confianza antes de dejarlo disponible. El primer usuario local que la complete se convierte en administrador.

Selecciona un perfil desde CMD antes de arrancar. Detén la instancia anterior primero. Usa nombres distintos en minúsculas ASCII con números, guiones o guiones bajos, máximo 40 caracteres. Evita nombres de dispositivos de Windows. Cada perfil tiene su propia base en data. El predeterminado es principal.

    set POS_PROFILE=almacen_sur
    iniciar.cmd

## Instalación limpia para desarrollo

Referencia probada en Windows x64 compilación 26200 con Python 3.13.5, Node 22.22.0, npm, MinGit 2.53 y Brave. Usa revisiones de seguridad mantenidas y repite las pruebas antes de distribuir. Consulta [la arquitectura](docs/ARCHITECTURE.md) para sistemas antiguos.

Instala Python 3.13 x64, Node 22 x64 (22.12 o posterior), Git y un navegador moderno. Desde CMD en la raíz, con internet únicamente para obtener paquetes, ejecuta

    python -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    npm.cmd --prefix frontend ci
    npm.cmd --prefix frontend run build
    iniciar.cmd

En esta copia env.cmd incorpora las herramientas portátiles de .tools y el entorno virtual al PATH de CMD. No copies .venv a otro equipo. Con dist compilado y Python instalado el servicio no requiere Node ni internet. Los scripts aplican migraciones al iniciar. Para trabajar con recarga del frontend abre backend.cmd y frontend.cmd en dos consolas y visita http://127.0.0.1:5173. Recompila tras cambiar el frontend.

## Respaldo y recuperación

Detén el servicio. En CMD selecciona el perfil que quieres copiar. Guarda el archivo resultante en un medio protegido y separado. Los archivos contienen información privada y hashes sin cifrado de disco incorporado. Restaura solo copias propias de confianza de las revisiones 001, 002, 003 y 004.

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

check.py usa Brave desde Program Files. Define POS_BROWSER con la ruta a otro Chromium si procede. Las pruebas crean perfiles aleatorios test- y start- en data, ignorados por Git. startup.py cierra los procesos que inicia. Para reproducir la sonda x86 en el equipo moderno ejecuta

    %windir%\Microsoft.NET\Framework\v4.0.30319\csc.exe /platform:x86 /out:poc\probe.exe poc\Probe.cs
    poc\probe.exe
