# Cambios

- El README de Markety incluye accesos a los archivos de cada función, los comandos de inicio y la ubicación de los datos privados.

- Se separaron catálogo, carrito, cobro y comprobantes del POS. Caja, clientes e informes tienen rutas independientes. Se agruparon los scripts de Windows, las migraciones y las pruebas por tipo. Los comandos de la raíz siguen disponibles.

- registro.cmd abre el asistente en un perfil nuevo con una dirección local independiente de la caja actual.

- Pestañas de venta independientes por jornada, aviso al salir y actualización de stock entre carritos.
- Vista previa térmica automática de 58 y 80 mm con marca de simulación por sesión del navegador e impresión manual.

- Nota opcional en el panel de cobro y carrito compartido entre Inventario y Punto de venta para artículos por unidad y peso.

- Notas internas opcionales por venta, disponibles en Historial y excluidas de la impresión.

## 0.4.0 · Carrito, kilos y cierre

- Carrito principal con búsqueda y catálogo desplegable, cobro lateral y edición de peso.
- Migración 004, inventario en gramos para venta por kilo, comprobantes y reversión.
- Distribución por medio de pago, gráfico horario y tickets filtrables por cierre.
- Pruebas de venta de 750 g con pago mixto y restauración de stock.

## 0.3.0 · Jornada comercial

- Inicio en POS, edición rápida, carritos temporales, pagos mixtos y fiados.
- Apertura opcional de fondo, cierre, reapertura, ajustes y resúmenes reales.
- Clientes, abonos, límites y bloqueo. Costos históricos y mínimos de stock.
- Migración 003 y catálogo aislado de 150 productos con demo.cmd.

## 0.2.0 · POS local

- Organización del frontend y servidor por módulos. Mapa en MODULOS.md.
- Migración 002 compatible con el administrador previo. Copias de revisiones 001 y 002.
- Empleados, inventario, ajustes, pagos manuales, comprobantes internos, historial y anulación transaccional.
- Pruebas de permisos, reintentos, reversión, restauración y venta a 1024 × 768.

- El registro explica cómo reiniciar un servidor antiguo que responde 405 al validar el negocio. Prueba de reintento sin logo ni recarga del formulario.

## Validación de registro y acceso

- Ejemplos de formato, errores por campo con borde rojo y foco en el primer error.
- El asistente valida los datos del negocio antes de abrir el paso de administrador.
- El acceso local de administrador único distingue usuario y contraseña incorrectos, lo que permite identificar el nombre de usuario mediante intentos. Revisar antes de habilitar red o múltiples cuentas.

## 0.1.0 · 21 de diciembre de 2026 · Desarrollo

- Sonda x86 de persistencia SQLite independiente.
- Alta de negocio y administrador, inicio y cierre de sesión, configuración por perfil y migración inicial.
- Panel de ejemplo, navegación y personalización visual local.
- Scripts Windows, pruebas de navegador y herramientas de respaldo y restauración en perfil nuevo.
