-- Icono de cada categoría.
--
-- Solo agrega una columna: la versión anterior de la app sigue funcionando.
alter table public.categories add column icon text;
comment on column public.categories.icon is
  'Icono elegido a mano (ver src/features/categories/icons.ts). Vacío: la app sugiere uno según el nombre.';
