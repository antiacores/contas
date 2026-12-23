-- Los colores que cada persona elige para su app. Vacíos = los neutros de siempre.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.
alter table public.user_settings
  add column background_color text,
  add column text_color text,
  add column accent_color text,
  -- Van los tres o ninguno: la app calcula la paleta completa a partir de ellos.
  add constraint user_settings_colors_together check (num_nulls(background_color, text_color, accent_color) in (0, 3)),
  add constraint user_settings_colors_format check (
    background_color ~ '^#[0-9a-f]{6}$' and text_color ~ '^#[0-9a-f]{6}$' and accent_color ~ '^#[0-9a-f]{6}$'
  );
comment on column public.user_settings.background_color is 'Tono del fondo elegido por la persona. La app lo ajusta para el modo claro y el oscuro.';
comment on column public.user_settings.text_color is 'Tono de la letra elegido por la persona.';
comment on column public.user_settings.accent_color is 'Tono de los botones y las gráficas elegido por la persona.';
