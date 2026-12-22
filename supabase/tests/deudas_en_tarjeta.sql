-- Pagar una deuda que está dentro de una tarjeta baja las dos cuentas y no es un gasto.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

insert into accounts (id, name, type, initial_balance) values
  ('00000000-0000-0000-0000-0000000000a1', 'Nómina', 'nomina', 5000),
  ('00000000-0000-0000-0000-0000000000a2', 'Tarjeta', 'credito', -3000);
insert into debts (id, name, total_amount, monthly_payment, next_due_date, account_id, card_id) values
  ('00000000-0000-0000-0000-0000000000c1', 'Reloj', 3000, 1000, '2027-01-26',
   '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2');

do $$
declare
  debt uuid := '00000000-0000-0000-0000-0000000000c1';
  card uuid := '00000000-0000-0000-0000-0000000000a2';
begin
  perform pay_debt(debt, '2027-01-26', '2027-02-26', 1000, '2027-01-26');
  assert (select array_agg(current_balance order by id) from accounts_with_balance) = array[4000, -2000]::numeric[],
    'baja la cuenta y lo que se debe en la tarjeta';
  assert (select count(*) from movements where type = 'gasto') = 0, 'no es un gasto nuevo';

  perform pay_debt(debt, '2027-02-26', '2027-03-26', 1000, '2027-02-26', false);
  assert (select remaining_balance from debts_with_balance where id = debt) = 1000, 'avanza la deuda';
  assert (select count(*) from movements) = 1, 'sin repetir el pago de la tarjeta';

  -- Sin su tarjeta vuelve a ser una deuda aparte: el pago siempre deja registro.
  delete from accounts where id = card;
  assert (select card_id from debts_with_balance where id = debt) is null, 'la tarjeta borrada no aparece';
  perform pay_debt(debt, '2027-03-26', '2027-04-26', 1000, '2027-03-26', false);
  assert (select count(*) from movements where type = 'gasto' and debt_id = debt) = 1, 'queda como gasto';
end;
$$;
rollback;
