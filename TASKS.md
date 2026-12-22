# TASKS

Las fases vienen de ROADMAP. Estados: `[x]` hecho, `[ ]` pendiente.

## Hecho

- [x] Fases 1 a 8: infraestructura, sesión, inicio, cuentas, movimientos, presupuestos, ahorros y estadísticas
- [x] Suscripciones y deudas (adelantadas de la versión 1.1)
- [x] Rediseño completo, registro rápido, modo oscuro, pruebas y CI (0.9.0)
- [x] Fase 9: exportar a CSV, Excel y PDF (0.10.0)
- [x] Importar movimientos desde CSV (0.11.0)

## Fase 10 · Versión 1.0

- [ ] Guardar el esquema de Supabase en el repositorio como migraciones (hoy solo existe en Supabase)
- [ ] Pruebas de los flujos principales en un navegador

## Necesitan cambios en la base de datos

- [ ] Traspasos entre cuentas de distinta moneda (guardar el monto que llega). Hoy la app no los permite
- [ ] Registrar pagos de suscripciones y deudas en una sola operación, para que no quede a medias si falla la conexión
- [ ] Etiquetas, notas, hora y comprobante en movimientos

## Después

- [ ] Calendario de pagos y recordatorios
- [ ] Avisos push, inversiones, finanzas compartidas
