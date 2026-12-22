-- Un traspaso entre monedas mueve cada saldo en la suya; sin monto recibido, llega lo mismo.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

insert into accounts (id, name, currency, initial_balance) values
  ('00000000-0000-0000-0000-0000000000a1', 'Pesos', 'MXN', 5000),
  ('00000000-0000-0000-0000-0000000000a2', 'Dólares', 'USD', 0),
  ('00000000-0000-0000-0000-0000000000a3', 'Ahorro', 'MXN', 0);
insert into movements (account_id, transfer_account_id, type, amount, transfer_amount) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', 'transferencia', 1820, 100),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a3', 'transferencia', 500, null);

do $$
begin
  assert (select array_agg(current_balance order by id) from accounts_with_balance) = array[2680, 100, 500]::numeric[],
    'cada saldo cambia en su moneda';
  begin
    insert into movements (account_id, type, amount, transfer_amount)
    values ('00000000-0000-0000-0000-0000000000a1', 'gasto', 10, 5);
    assert false, 'solo los traspasos llevan monto recibido';
  exception when check_violation then null;
  end;
end;
$$;
rollback;
