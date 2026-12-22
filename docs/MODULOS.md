# Dónde editar cada parte

Abre la carpeta Minimarket-POS en VS Code. Usa Ctrl + P y escribe el nombre de archivo. Para ver los cambios de React ejecuta backend.cmd y frontend.cmd. Si cambias Python reinicia el servicio. Para actualizar la versión de iniciar.cmd ejecuta desde CMD en la raíz las dos líneas siguientes.

    call env.cmd
    npm.cmd --prefix frontend run build

## Interfaz en frontend/src

| Quiero cambiar | Archivo |
|---|---|
| Menú, orden y nombres | app/navigation.ts |
| Distribución y pantallas por rol | app/Workspace.tsx |
| Estado de sesión y asistente | app/useSession.ts |
| Registro, acceso y validación | modules/auth/Access.tsx, Credentials.tsx y validate.ts |
| Configuración, logo y colores | modules/business/Settings.tsx y model.ts |
| Apertura, cierre, reapertura y fondo | modules/cash/Register.tsx y model.ts |
| Resúmenes y cierres anteriores | modules/cash/Reports.tsx |
| Gráficos y ventas desplegables | modules/cash/SalesChart.tsx y styles/charts.css |
| Ingreso de peso y conversión a gramos | modules/pos/cart/Weight.tsx y shared/units.ts |
| Formulario compartido de productos | modules/inventory/ProductFields.tsx |
| Distribución del carrito | styles/basket.css |
| Clientes, crédito y abonos | modules/customers/Customers.tsx |
| Edición desde la venta | modules/pos/catalog/QuickEdit.tsx |
| Productos y ajustes de stock | modules/inventory/Inventory.tsx |
| Venta compartida entre Inventario y POS | modules/pos/SalesWorkspace.tsx y cart/useSale.ts |
| Pantalla de venta | modules/pos/Pos.tsx |
| Escáner y búsqueda | modules/pos/catalog/Picker.tsx |
| Lista del carrito | modules/pos/cart/Cart.tsx |
| Cobro, descuentos y nota | modules/pos/checkout/Payment.tsx |
| Controles de formularios | shared/ui/ |
| Pestañas por cliente | modules/pos/cart/SaleTabs.tsx y useSale.ts |
| Vista previa térmica | modules/pos/receipts/Preview.tsx y styles/tickets.css |
| Historial, anulación y comprobante | modules/pos/receipts/Receipt.tsx |
| Cuentas de empleado | modules/users/Users.tsx |
| Estilos de cada sección e impresión | styles/base.css, navigation.css, forms.css, commerce.css y responsive.css |
| Peticiones, formato CLP y fechas | shared/api.ts y shared/commerce.ts |

## Servidor en backend

| Responsabilidad | Archivo |
|---|---|
| Arranque y registro de rutas | launch.py y main.py |
| Perfiles, usuarios y configuración persistente | db.py |
| Validación del registro | domain.py |
| Sesiones, módulos y permisos | security.py |
| Errores y origen local | http.py |
| Rutas HTTP | routes/auth.py, business.py, inventory.py, users.py y sales.py |
| Transacciones de escritura | routes/transactions.py |
| Datos de entrada de inventario y ventas | commerce/contracts.py |
| Tablas de productos, ventas y movimientos | commerce/models.py |
| Movimientos de stock | commerce/inventory.py |
| Cobro, reintento y anulación | commerce/service.py |
| Caja | routes/register.py y commerce/register.py |
| Validaciones de caja y clientes | commerce/cash_contracts.py |
| Fiados y abonos | routes/customers.py |
| Informes | routes/reports.py |
| Datos de prueba aislados | demo.py y ../demo.cmd |
| Copias y restauración | backup.py |

## Mantenimiento

- Para agregar una pantalla registra su navegación y su vista. Declara sus rutas antes del montaje estático en backend/main.py. Valida permisos en el servidor aunque el menú oculte la opción.
- Los cambios de esquema se agregan en backend/migrations/versions con una revisión nueva. Conserva las revisiones ya aplicadas.
- tests/check.py recorre el navegador, tests/api/commerce.py verifica restricciones desde la API dentro de ese recorrido, tests/integration/recovery.py prueba la migración y tests/integration/startup.py verifica el arranque. El registro se prueba en tests/integration/registration.py y las ventas por peso en tests/e2e/weighted.py.
- Los comandos de la raíz delegan en scripts/windows/. Edita ahí los lanzadores.
- data y backups contienen información privada. Evita editar sus archivos a mano. frontend/dist es generado. Las dependencias están en .tools, .venv y frontend/node_modules.
- poc contiene únicamente la prueba experimental x86. Revisa ARCHITECTURE.md antes de distribuir en equipos antiguos.
