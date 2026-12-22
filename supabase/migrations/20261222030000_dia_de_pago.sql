-- Un pago del día 31 cae el 28 en febrero. Sin recordar el día original, los
-- siguientes se quedaban en 28. Aquí se guarda ese día.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.

alter table public.subscriptions
  add column payment_day smallint check (payment_day between 1 and 31);
alter table public.debts
  add column payment_day smallint check (payment_day between 1 and 31);

comment on column public.subscriptions.payment_day is
  'Día del mes en que toca pagar. Solo cuenta si next_payment_date es fin de mes. Vacío: el día de esa fecha.';
comment on column public.debts.payment_day is
  'Día del mes en que toca pagar. Solo cuenta si next_due_date es fin de mes. Vacío: el día de esa fecha.';

create or replace view public.debts_with_balance with (security_invoker = true) as
select
  d.id, d.user_id, d.name, d.total_amount, d.interest_rate, d.monthly_payment, d.next_due_date, d.account_id,
  d.color, d.active, d.created_at,
  d.total_amount - coalesce(sum(dp.amount), 0) as remaining_balance,
  d.payment_day
from public.debts d
left join public.debt_payments dp on dp.debt_id = d.id
group by d.id;
