-- Registrar un pago toca varias tablas. Antes la app las cambiaba una por una y,
-- si fallaba la conexión a la mitad, quedaba el gasto sin avanzar la fecha (o al
-- revés). Dentro de una función, todo se guarda junto o no se guarda nada.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.

-- p_due_date es la fecha que la persona está viendo. Si ya cambió, alguien más
-- (otro dispositivo, un doble toque) registró ese pago y no debe repetirse.
create function public.pay_subscription(
  p_subscription_id uuid,
  p_due_date date,
  p_next_date date,
  p_amount numeric,
  p_description text,
  p_date date
) returns void
language plpgsql
set search_path = ''
as $$
declare
  sub public.subscriptions;
begin
  update public.subscriptions
  set next_payment_date = p_next_date
  where id = p_subscription_id and next_payment_date = p_due_date
  returning * into sub;

  if not found then
    raise exception 'El pago ya estaba registrado' using errcode = 'PT409';
  end if;

  insert into public.movements (account_id, category_id, type, description, amount, date, subscription_id)
  values (sub.account_id, sub.category_id, 'gasto', p_description, p_amount, p_date, sub.id);
end;
$$;

create function public.pay_debt(
  p_debt_id uuid,
  p_due_date date,
  p_next_date date,
  p_amount numeric,
  p_date date
) returns void
language plpgsql
set search_path = ''
as $$
declare
  debt public.debts;
  remaining numeric;
begin
  -- `for update` hace esperar a otro pago de la misma deuda hasta que este termine.
  select * into debt from public.debts where id = p_debt_id and next_due_date = p_due_date for update;
  if not found then
    raise exception 'El pago ya estaba registrado' using errcode = 'PT409';
  end if;

  select debt.total_amount - coalesce(sum(amount), 0) into remaining
  from public.debt_payments where debt_id = p_debt_id;
  if p_amount > remaining then
    raise exception 'El pago es mayor a lo que falta' using errcode = 'PT409';
  end if;

  insert into public.debt_payments (debt_id, amount, date) values (debt.id, p_amount, p_date);
  insert into public.movements (account_id, type, description, amount, date, debt_id)
  values (debt.account_id, 'gasto', debt.name, p_amount, p_date, debt.id);
  update public.debts set next_due_date = p_next_date, active = active and remaining > p_amount where id = debt.id;
end;
$$;

-- Corren con los permisos de quien las llama, así que cada persona solo paga lo suyo.
revoke execute on function public.pay_subscription(uuid, date, date, numeric, text, date) from public, anon;
revoke execute on function public.pay_debt(uuid, date, date, numeric, date) from public, anon;
grant execute on function public.pay_subscription(uuid, date, date, numeric, text, date) to authenticated;
grant execute on function public.pay_debt(uuid, date, date, numeric, date) to authenticated;

-- El límite de crédito se agregó a la tabla después de crear la vista. Las
-- columnas nuevas de una vista solo pueden ir al final.
create or replace view public.accounts_with_balance with (security_invoker = true) as
select
  a.id, a.user_id, a.name, a.bank, a.type, a.color, a.initial_balance, a.currency, a.created_at, a.position,
  a.initial_balance
    + coalesce(sum(case when m.type = 'ingreso' then m.amount end), 0)
    - coalesce(sum(case when m.type = 'gasto' then m.amount end), 0)
    - coalesce(sum(case when m.type = 'transferencia' and m.account_id = a.id then m.amount end), 0)
    + coalesce(sum(case when m.type = 'transferencia' and m.transfer_account_id = a.id then m.amount end), 0)
    + coalesce(sum(case when m.type = 'ajuste' then m.amount end), 0)
    - coalesce((select sum(gc.amount) from public.goal_contributions gc where gc.account_id = a.id), 0)
    as current_balance,
  a.credit_limit
from public.accounts a
left join public.movements m on m.account_id = a.id or m.transfer_account_id = a.id
group by a.id;

-- Índices para lo que la app consulta siempre: movimientos por fecha, saldos y avances.
create index movements_user_date_idx on public.movements (user_id, date desc);
create index movements_account_idx on public.movements (account_id);
create index movements_transfer_account_idx on public.movements (transfer_account_id);
create index goal_contributions_goal_idx on public.goal_contributions (goal_id);
create index goal_contributions_account_idx on public.goal_contributions (account_id);
create index debt_payments_debt_idx on public.debt_payments (debt_id);
