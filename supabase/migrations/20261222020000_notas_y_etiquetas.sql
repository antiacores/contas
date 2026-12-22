-- Notas y etiquetas en los movimientos. Las dos son opcionales.
--
-- Solo agrega columnas: la versión anterior de la app sigue funcionando.

alter table public.movements
  add column note text,
  add column tags text[] not null default '{}';

comment on column public.movements.tags is 'Palabras libres para agrupar, como "viaje". En minúsculas y sin repetir.';
