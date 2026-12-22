-- Una compra a meses o un plan de pagos vive dentro de una tarjeta: pagarlo no es un
-- gasto nuevo, es dinero que pasa de una cuenta a la tarjeta y baja lo que se debe.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.

-- Sin llave foránea a propósito: con dos llaves de debts a accounts, la versión
-- publicada no sabría cuál usar al pedir la cuenta y dejaría de mostrar las deudas.
-- Si la tarjeta se borra, la vista y pay_debt la tratan como vacía.
alter table public.debts
  add column card_id uuid,
  add constraint debts_card_check check (card_id <> account_id);
comment on column public.debts.card_id is 'Tarjeta que ya incluye esta deuda en su saldo. Vacío: es una deuda aparte.';

create or replace view public.debts_with_balance with (security_invoker = true) as
select
  d.id, d.user_id, d.name, d.total_amount, d.interest_rate, d.monthly_payment, d.next_due_date, d.account_id,
  d.color, d.active, d.created_at,
  d.total_amount - coalesce(sum(dp.amount), 0) as remaining_balance,
  d.payment_day,
  (select a.id from public.accounts a where a.id = d.card_id and a.type = 'credito') as card_id
from public.debts d
left join public.debt_payments dp on dp.debt_id = d.id
group by d.id;

-- Se reemplaza en vez de agregar otra con el mismo nombre: así hay una sola pay_debt
-- y las llamadas de la versión anterior, sin p_with_movement, siguen llegando a ella.
drop function public.pay_debt(uuid, date, date, numeric, date);
create function public.pay_debt(
  p_debt_id uuid,
  p_due_date date,
  p_next_date date,
  p_amount numeric,
  p_date date,
  p_with_movement boolean default true -- false: ya se registró junto con el pago de la tarjeta
) returns void
language plpgsql
set search_path = ''
as $$
declare
  debt public.debts;
  remaining numeric;
  card uuid;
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

  select id into card from public.accounts where id = debt.card_id and type = 'credito';

  insert into public.debt_payments (debt_id, amount, date) values (debt.id, p_amount, p_date);
  if card is null then
    insert into public.movements (account_id, type, description, amount, date, debt_id)
    values (debt.account_id, 'gasto', debt.name, p_amount, p_date, debt.id);
  elsif p_with_movement then
    insert into public.movements (account_id, transfer_account_id, type, description, amount, date, debt_id)
    values (debt.account_id, card, 'transferencia', debt.name, p_amount, p_date, debt.id);
  end if;
  update public.debts set next_due_date = p_next_date, active = active and remaining > p_amount where id = debt.id;
end;
$$;

revoke execute on function public.pay_debt(uuid, date, date, numeric, date, boolean) from public, anon;
grant execute on function public.pay_debt(uuid, date, date, numeric, date, boolean) to authenticated;
