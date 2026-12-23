-- Los días de una tarjeta se guardan juntos y la vista los devuelve.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

-- La versión anterior de la app no manda los días.
insert into accounts (name, type, initial_balance) values ('Sin días', 'credito', -100);
insert into accounts (name, type, initial_balance, cutoff_day, due_day) values ('Nu', 'credito', -3000, 16, 26);

do $$
begin
  assert (select (cutoff_day, due_day, current_balance) = (16, 26, -3000) from accounts_with_balance where name = 'Nu'),
    'la vista trae los días y el saldo';
  assert (select cutoff_day is null and due_day is null from accounts_with_balance where name = 'Sin días'),
    'los días son opcionales';

  update accounts set paid_through = '2026-12-26' where name = 'Nu';
  assert (select paid_through = '2026-12-26' and current_balance = -3000 from accounts_with_balance where name = 'Nu'),
    'marcarla como pagada no cambia lo que debe';

  begin
    update accounts set due_day = null where name = 'Nu';
    raise exception 'aceptó un día sin el otro';
  exception when check_violation then null;
  end;
  begin
    update accounts set cutoff_day = 32 where name = 'Nu';
    raise exception 'aceptó el día 32';
  exception when check_violation then null;
  end;
end;
$$;
rollback;
