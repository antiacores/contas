-- Los colores son de cada persona, van los tres juntos y en formato #rrggbb.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

-- La versión anterior de la app no manda colores.
insert into user_settings (user_id, currency) values ('00000000-0000-0000-0000-000000000001', 'USD');
update user_settings set background_color = '#fdeef2', text_color = '#4a2836', accent_color = '#b4567a';

do $$
begin
  begin
    update user_settings set text_color = null;
    raise exception 'aceptó solo dos colores';
  exception when check_violation then null;
  end;
  begin
    update user_settings set text_color = 'red;}';
    raise exception 'aceptó algo que no es un color';
  exception when check_violation then null;
  end;
end;
$$;

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
do $$
begin
  assert (select count(*) = 0 from user_settings), 'nadie ve los colores de otra persona';
  update user_settings set background_color = null, text_color = null, accent_color = null;
end;
$$;

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
do $$
begin
  assert (select background_color = '#fdeef2' and currency = 'USD' from user_settings), 'nadie cambia los colores de otra persona';
end;
$$;
rollback;
