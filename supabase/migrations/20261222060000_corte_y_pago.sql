-- Día de corte y día límite de pago de una tarjeta de crédito.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.
alter table public.accounts
  add column cutoff_day smallint check (cutoff_day between 1 and 31),
  add column due_day smallint check (due_day between 1 and 31),
  add constraint accounts_card_days_check check ((cutoff_day is null) = (due_day is null));
comment on column public.accounts.cutoff_day is 'Día del mes en que corta la tarjeta. En un mes más corto, el último día.';
comment on column public.accounts.due_day is 'Día límite de pago: el primero que llega después del corte.';

-- Igual que antes, con los dos días al final.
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
  a.due_day
from public.accounts a
left join public.movements m on m.account_id = a.id or m.transfer_account_id = a.id
group by a.id;
