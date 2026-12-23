# CLAUDE.md

Guía para asistentes de IA (y personas) que trabajen en este repositorio.

## Proyecto

**Contas**: PWA de finanzas personales, de una sola persona por ahora. Debe sentirse tranquila, elegante y rápida; nunca como una hoja de Excel ni como la app de un banco. Antes de agregar algo, responde: _¿hace más fácil administrar el dinero?_ Si no, no se hace.

Metas: registrar un gasto en menos de 5 segundos, encontrar un movimiento en menos de 10 y ver el patrimonio en 1.

## Antes de escribir código

1. Lee [DECISIONS.md](DECISIONS.md) y [TASKS.md](TASKS.md).
2. Si lo que se pide contradice la documentación, avisa antes de seguir.

## Reglas

- **Textos de la app, comentarios y documentación en español**, con palabras sencillas. Los nombres en el código van en inglés, como el resto del repositorio.
- **Celular primero**, a 390 px y también a 320 px; después escritorio.
- **Colores por su papel** (`bg-surface`, `text-muted`), definidos en `src/styles/index.css`. Nunca hexadecimales en las pantallas: se rompería el modo oscuro. Únicas excepciones: el color que la persona elige para una categoría y las muestras de la pantalla Colores. Un color nuevo en `index.css` se agrega también en `src/lib/colors/palette.ts` (D-025).
- **No redefinir `--spacing-N`** de Tailwind (D-002).
- **Fechas** solo con `src/lib/dates.ts`; nunca `toISOString()` para obtener un día (D-003).
- **Dinero** solo con `src/lib/format.ts`. Para sumar cuentas, convertir antes con `useCurrencyRates`.
- **Formularios** con `FormSheet` y los campos de `components/ui/fields.tsx`.
- **Listas que pueden pasar de 1,000 filas** con `fetchAll`.
- Iconos solo de Lucide. Vidrio y animaciones con las clases de `src/styles/index.css` (D-014); toda animación va dentro de su bloque de "reducir movimiento".
- Cada decisión técnica importante va en DECISIONS.md; al terminar, actualiza TASKS.md y CHANGELOG.md.

## Base de datos

La estructura está en `supabase/migrations/`, en orden. Un cambio siempre es una migración nueva; nunca se edita una que ya se corrió ni se cambia algo a mano en Supabase.

- Se corre en Supabase con el visto bueno de Antía y **antes** de unir el PR que la necesita. Debe funcionar también con la versión anterior de la app.
- Lo que toca varias tablas a la vez va en una función de la base (D-011).
- Tablas nuevas: RLS activo, permisos para `authenticated` y `user_id default auth.uid()`.
- La CI corre las migraciones en una base vacía y las pruebas de `supabase/tests/`.

## Git

- Nunca trabajes directo en `main`: unir a `main` publica en Vercel.
- Conventional Commits, un commit por cambio lógico.
- Un PR por entrega, con qué cambia y cómo probarlo. Antía los une.
- Antes de subir: `npm run format:check && npm run lint && npm test && npm run build`.
- Nunca subas `.env`, claves ni datos financieros reales.
