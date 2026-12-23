-- Marcar el pago de una tarjeta como hecho, aunque se haya abonado solo una parte.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.
alter table public.accounts add column paid_through date;
comment on column public.accounts.paid_through is 'Fecha límite del último pago que la persona dio por hecho en esta tarjeta.';

-- Igual que antes, con la fecha al final.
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
  a.credit_limit,
  a.cutoff_day,
  a.due_day,
  a.paid_through
from public.accounts a
left join public.movements m on m.account_id = a.id or m.transfer_account_id = a.id
group by a.id;
