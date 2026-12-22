-- Prueba los pagos y los permisos con los mismos roles que usa la app.
-- Cualquier `assert` que falle detiene todo; al final se deshacen los cambios.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

insert into accounts (id, name, type, initial_balance, credit_limit)
values ('00000000-0000-0000-0000-0000000000a1', 'Tarjeta', 'credito', -100, 5000);
insert into subscriptions (id, name, amount, frequency, next_payment_date, account_id)
values ('00000000-0000-0000-0000-0000000000b1', 'Música', 139, 'mensual', '2027-01-31', '00000000-0000-0000-0000-0000000000a1');
insert into debts (id, name, total_amount, monthly_payment, next_due_date, account_id)
values ('00000000-0000-0000-0000-0000000000c1', 'Celular', 300, 200, '2027-01-15', '00000000-0000-0000-0000-0000000000a1');

do $$
declare
  account uuid := '00000000-0000-0000-0000-0000000000a1';
  sub uuid := '00000000-0000-0000-0000-0000000000b1';
  debt uuid := '00000000-0000-0000-0000-0000000000c1';
begin
  assert (select credit_limit from accounts_with_balance where id = account) = 5000, 'la vista incluye el límite';

  perform pay_subscription(sub, '2027-01-31', '2027-02-28', 139, 'Música', '2027-01-30');
  assert (select next_payment_date from subscriptions where id = sub) = '2027-02-28', 'avanza la fecha';
  assert (select count(*) from movements where subscription_id = sub) = 1, 'crea el gasto';

  begin
    perform pay_subscription(sub, '2027-01-31', '2027-02-28', 139, 'Música', '2027-01-30');
    assert false, 'no debe aceptar el mismo pago dos veces';
  exception when sqlstate 'PT409' then null;
  end;

  -- Un monto inválido falla al crear el gasto: la fecha tampoco debe moverse.
  begin
    perform pay_subscription(sub, '2027-02-28', '2027-03-28', 0, 'Música', '2027-02-28');
    assert false, 'no debe aceptar un monto de cero';
  exception when check_violation then null;
  end;
  assert (select next_payment_date from subscriptions where id = sub) = '2027-02-28', 'todo o nada';

  perform pay_debt(debt, '2027-01-15', '2027-02-15', 200, '2027-01-15');
  assert (select remaining_balance from debts_with_balance where id = debt) = 100, 'baja lo que falta';
  assert (select active from debts where id = debt), 'sigue activa';

  begin
    perform pay_debt(debt, '2027-02-15', '2027-03-15', 101, '2027-02-15');
    assert false, 'no debe aceptar más de lo que falta';
  exception when sqlstate 'PT409' then null;
  end;

  perform pay_debt(debt, '2027-02-15', '2027-03-15', 100, '2027-02-15');
  assert not (select active from debts where id = debt), 'queda liquidada';
  assert (select current_balance from accounts_with_balance where id = account) = -539, 'el saldo cuadra';
end;
$$;

-- Otra persona no ve ni puede pagar lo ajeno.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
do $$
begin
  assert (select count(*) from accounts) = 0 and (select count(*) from movements) = 0, 'no ve lo ajeno';
  begin
    perform pay_subscription('00000000-0000-0000-0000-0000000000b1', '2027-02-28', '2027-03-28', 139, 'x', '2027-02-28');
    assert false, 'no debe pagar lo ajeno';
  exception when sqlstate 'PT409' then null;
  end;
end;
$$;

-- Sin sesión no se puede llamar.
set local role anon;
do $$
begin
  perform pay_debt('00000000-0000-0000-0000-0000000000c1', '2027-01-15', '2027-02-15', 1, '2027-01-15');
  raise exception 'sin sesión no debe poder pagar';
exception when insufficient_privilege then null;
end;
$$;
rollback;
