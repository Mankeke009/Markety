# Desarrollo

- Responde en español. Explica cambios importantes antes de realizarlos. Mantén la fase acordada.
- Conserva las reglas puras en backend/domain.py, la persistencia en backend/db.py y las rutas en backend/routes y el registro de rutas en backend/main.py. Mantén las operaciones comerciales en backend/commerce y revisa docs/MODULOS.md.
- Toda modificación de esquema requiere migración Alembic y prueba de restauración. No uses create_all en producción. Usa transacciones y pesos CLP enteros. Presenta fechas en America/Santiago.
- TypeScript estricto. Valida en ambos extremos. Reserva el catálogo de prueba para backend/demo.py y el perfil demo_minimarket. No introduzcas datos ficticios en perfiles reales.
- Sin CDN, telemetría, recursos remotos, secretos en Git ni exposición de la API a la red. Nunca registres contraseñas o tokens.
- Ejecuta las comprobaciones de README.md y actualiza el registro de cambios. Verifica 1024 × 768 y teclado. Para declarar soporte registra versión, arquitectura, hardware, periféricos y evidencia de ejecución real o virtual.
- No agregues SII ni compatibilidad antigua basada en dependencias obsoletas sin revisar el plan con el usuario.
