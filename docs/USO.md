# Guía de uso del minimarket

## Jornada y caja

Al entrar, Punto de venta ofrece **Empezar el día**. El monto inicial es opcional. En blanco no habrá efectivo esperado ni diferencia. Con 0 se calculan ambos. La jornada continúa aunque cambie la fecha del computador. Administrador y empleado pueden abrir y cerrar caja. Caja queda accesible si Ventas está habilitado.

En Caja el administrador puede corregir el fondo con motivo y registrar ingresos, retiros y gastos en efectivo. Registra los retiros por separado de los gastos del negocio. Para cerrar ingresa el efectivo contado y, opcionalmente, cuánto deseas dejar. El retiro sugerido es informativo. Puedes imprimir el cierre y reutilizar el fondo al comenzar otra jornada.

Solo el administrador puede reabrir la última jornada cerrada y únicamente antes de empezar otra. Si ya retiraste dinero físicamente, al reabrir registra ese retiro. Cada cierre permanece en el historial. El informe suma las ventas vigentes una vez por jornada. Solo se anulan ventas de la jornada abierta. Las ventas anteriores a la revisión 003 se conservan en Historial sin imputarlas a jornadas nuevas.

En Informes solicita la semana de lunes a hoy o un intervalo por fecha de apertura. La ganancia estimada resta el costo al vender y los gastos registrados. Una venta con costos faltantes deja la ganancia sin determinar. El dinero inicial y los abonos no incrementan la ganancia.

## Demostración independiente

Para repetir el asistente de registro sin detener el negocio ni la demostración, ejecuta `registro.cmd`. Se abre http://127.0.0.2:8766 con un perfil de prueba vacío. Cada inicio crea una base independiente en data. Anota el nombre registro-… que aparece en la consola. Para repetir el alta, detén solo esa consola con Ctrl+C y ejecuta registro.cmd otra vez. Para retomar un perfil ya creado, usa su nombre en POS_PROFILE con iniciar.cmd cuando el puerto 8765 esté libre.

Detén la instancia con Ctrl+C antes de cambiar de perfil. Ejecuta demo.cmd y crea tu cuenta de prueba en el asistente. El perfil demo_minimarket contiene 150 productos con códigos del 00001 al 00150 y tres clientes ficticios. Para volver al perfil principal detén la demostración y abre iniciar.cmd desde otra terminal.

## Carrito y productos por kilo

En Inventario elige Por unidad o Por kilo al crear el producto. Los artículos anteriores conservan su venta por unidad. La unidad queda fija para proteger los movimientos históricos. Para productos por kilo ingresa precios en CLP por kg y existencias en kg con hasta tres decimales. Un ajuste de -0,250 descuenta 250 g.

El carrito ocupa la columna grande. El botón Productos despliega el catálogo y Escape lo oculta. Al escanear o elegir un producto por kilo escribe el peso en kilos o cambia a gramos. Otra lectura suma peso. Pulsa el peso de la línea para reemplazarlo. El máximo por línea es 99,999 kg. El precio y el costo se redondean al peso por línea agrupada.

En Caja consulta la distribución de pagos y las ventas por hora. Abre Detalle de ventas y elige un medio. Un pago mixto solo aporta el importe de ese medio. El administrador ve todas las ventas vigentes del cierre, el empleado solo sus propios tickets y horas. Los cierres previos a la revisión 004 conservan el desglose agregado disponible sin reconstruir listas históricas.

## Ventas simultáneas y simulación de impresión

Pulsa Nueva venta para abrir otro carrito en el mismo POS. Vuelve a Venta 1 o Venta 2 para recuperar productos, nota, cliente, descuentos y pago. No se reserva inventario hasta confirmar el cobro. Cerrar una pestaña con productos pide confirmación.

Al cobrar se genera en pantalla el comprobante interno. Elige 58 u 80 mm para comparar formatos. Historial indica Simulado en los tickets visualizados en esta pestaña del navegador. La marca también aparece al abrir un comprobante antiguo y no acredita una impresión física. Imprimir o guardar PDF abre el diálogo del navegador. El ancho físico depende del papel y del controlador. No se envían trabajos automáticamente a Windows.

## Primera venta

Con productos en el carrito, en el panel derecho de Cobro abre **Agregar nota (opcional)** para escribir hasta 500 caracteres. La nota se conserva al cambiar de venta. Tras cobrar, abre la venta marcada **Con nota** en Historial para leerla. La nota es interna y no se imprime.

1. Ingresa como administrador y abre Inventario. Registra nombre, código único, precio de venta, costo de compra, mínimo y stock inicial.
2. En Usuarios crea una cuenta de empleado si la necesitas. Cierra sesión y entra con esa cuenta para usar el modo empleado.
3. En Punto de venta busca un producto o escribe el código completo y presiona Enter. Ajusta las cantidades. El administrador también puede aplicar un descuento fijo.
4. Elige efectivo e indica cuánto recibiste, o verifica externamente el pago con tarjeta o transferencia. Registrar venta confirma el movimiento real del inventario. Imprime el comprobante interno si corresponde. No tiene validez tributaria.
5. Historial muestra las últimas 50 operaciones de la cuenta o de todo el negocio para administradores. Selecciona una venta para reimprimirla o anularla con motivo como administrador. El stock se repone una sola vez.

Usa una pestaña del navegador por caja y las pestañas internas para distintos clientes. Con caja abierta puedes pasar entre Punto de venta e Inventario conservando los productos, la nota y los datos de cobro. En Inventario usa Agregar o Pesar y luego Ver carrito. Crear producto abre el formulario de registro para administradores. Recargar la página, cerrar caja o cerrar sesión descarta los carritos sin cobrar. Si se interrumpe una solicitud, revisa Historial antes de empezar una venta nueva.

En Clientes y fiados el administrador registra clientes, límite y día de pago, y puede bloquear nuevos fiados. Ambos roles pueden fiar dentro del límite y registrar abonos con la caja abierta. Los saldos son por cliente. El día es informativo. El pago mixto exige que la suma coincida con el total. Un abono no es una nueva venta.
