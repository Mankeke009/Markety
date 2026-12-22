# Plan por etapas

La revisión 004 permite ingresar pesos manualmente en gramos o kilos. La lectura automática desde balanza física sigue pendiente de verificación.

La revisión 003 incorpora caja diaria, reapertura, fiados, abonos, pagos mixtos e informes semanales. Por solicitud del usuario se priorizó el flujo web sobre el laboratorio de compatibilidad.

Por prioridad del usuario se adelantó la primera versión web de inventario, cuentas y POS de las etapas 3 a 5. Ya incluye venta por unidad, pagos manuales, anulación, movimientos y permisos de dos roles. Quedan pendientes las pruebas en hardware antiguo, lotes, categorías, costos, permisos configurables, vencimientos automáticos de fiados e informes exportables. Los siguientes puntos describen el alcance completo de cada etapa.

1. Base moderna y prueba x86. Cerrar la validación en la matriz objetivo antes de prometer soporte.
2. Laboratorio de compatibilidad. Probar primero la caja autónoma en XP SP3 x86 y 7 SP1 con 1 y 2 GB. Evaluar Win32, SQLite redistribuible, autenticación y periféricos. Comparar con la web local en 10 y 11. Decidir qué equipos son comercialmente sostenibles.
3. Catálogo e inventario. Productos, categorías, SKU, códigos, precios CLP, lotes, vencimientos y movimientos auditados. Contratos y casos comunes para los clientes viables.
4. Permisos, usuarios, auditoría y caja. Apertura, ingresos, egresos, cierre y cuadratura por responsable.
5. Venta transaccional, descuentos, medios de pago, vuelto, anulación, stock e impresión de comprobantes internos.
6. Proveedores, compras, deuda, gastos, informes, exportaciones y panel con datos reales.
7. Instalación, recuperación guiada, actualizaciones firmadas, pruebas de carga y piloto. Evaluar Tauri en sistemas modernos y SII como proyecto separado.

Cada etapa exige pruebas funcionales y de recuperación antes de avanzar.
