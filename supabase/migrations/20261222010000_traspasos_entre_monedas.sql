-- Un traspaso guardaba un solo monto, así que entre una cuenta en pesos y otra en
-- dólares uno de los dos saldos quedaba mal. Ahora puede guardar también cuánto
-- llegó. Vacío significa que llegó lo mismo que salió, como en todos los anteriores.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.

alter table public.movements
  add column transfer_amount numeric(14, 2),
  add constraint movements_transfer_amount_check
    check (transfer_amount is null or (type = 'transferencia' and transfer_amount > 0));

comment on column public.movements.transfer_amount is
  'Lo que llega a transfer_account_id, en la moneda de esa cuenta. Vacío: lo mismo que amount.';

create or replace view public.accounts_with_balance with (security_invoker = true) as
select
  a.id, a.user_id, a.name, a.bank, a.type, a.color, a.initial_balance, a.currency, a.created_at, a.position,
  a.initial_balance
    + coalesce(sum(case when m.type = 'ingreso' then m.amount end), 0)
    - coalesce(sum(case when m.type = 'gasto' then m.amount end), 0)
    - coalesce(sum(case when m.type = 'transferencia' and m.account_id = a.id then m.amount end), 0)
    + coalesce(sum(case when m.type = 'transferencia' and m.transfer_account_id = a.id
        then coalesce(m.transfer_amount, m.amount) end), 0)
    + coalesce(sum(case when m.type = 'ajuste' then m.amount end), 0)
    - coalesce((select sum(gc.amount) from public.goal_contributions gc where gc.account_id = a.id), 0)
    as current_balance,
  a.credit_limit
from public.accounts a
left join public.movements m on m.account_id = a.id or m.transfer_account_id = a.id
group by a.id;
