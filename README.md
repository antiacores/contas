# Contas

Tus finanzas, en orden. App web instalable (PWA) de finanzas personales: cuentas, movimientos, presupuestos, ahorros, suscripciones, deudas, calendario de pagos, estadísticas y exportación a PDF, Excel o CSV, e importación del estado de cuenta en PDF o CSV.

## Empezar

Necesitas Node 22 y un proyecto de Supabase.

```bash
npm install
cp .env.example .env   # y llena los valores
npm run dev            # http://localhost:5173
```

| Variable                 | Para qué sirve                                                              |
| ------------------------ | --------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Dirección de tu proyecto de Supabase                                        |
| `VITE_SUPABASE_ANON_KEY` | Clave pública de Supabase                                                   |
| `VITE_LOGO_DEV_TOKEN`    | Opcional. Logos de bancos y servicios (logo.dev); sin ella se ven iniciales |

## Comandos

```bash
npm run dev        # desarrollo
npm test           # pruebas
npm run e2e        # recorre la app en un navegador (necesita la base de pruebas)
npm run lint       # reglas de código
npm run format     # da formato al código
npm run build      # revisa tipos y compila
```

`npm run e2e` usa una base local con datos inventados, nunca la de Supabase. Se prepara con los mismos pasos que el trabajo `base-de-datos` de [ci.yml](.github/workflows/ci.yml), que corre estos recorridos en cada PR.

## Estructura

```
src/
  components/      menú, logotipo y piezas compartidas
  components/ui/   botones, campos, hojas, listas y estados (el sistema de diseño)
  features/        una carpeta por tema: accounts, movements, budgets, goals…
    <tema>/api/    consultas a Supabase
  lib/             fechas, dinero, errores, caché, tema, sesión
  routes/          acceso con sesión
  styles/          colores y tipografía
e2e/               recorridos de la app en un navegador
supabase/
  migrations/      estructura de la base de datos, en orden
  tests/           pruebas de pagos y permisos
```

Las decisiones están en [DECISIONS.md](DECISIONS.md), lo pendiente en [TASKS.md](TASKS.md) y los cambios por versión en [CHANGELOG.md](CHANGELOG.md).
