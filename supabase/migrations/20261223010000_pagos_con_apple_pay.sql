-- Pagos con Apple Pay: una automatización de Atajos en el iPhone manda cada
-- compra a `register_wallet_payment` y queda como un gasto normal.
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.

-- La clave con la que el iPhone de cada persona se identifica. Solo sirve para
-- agregar gastos: con ella no se puede leer, cambiar ni borrar nada.
create table public.wallet_access (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  key text not null unique default replace(gen_random_uuid()::text, '-', ''),
  timezone text not null,
  last_received_at timestamptz,
  created_at timestamptz not null default now(),
  -- Falla al guardar si la zona horaria no existe, y no después, con cada pago.
  constraint wallet_access_timezone check ((timestamptz '2026-01-01 00:00Z' at time zone timezone) is not null)
);
comment on column public.wallet_access.timezone is 'Zona horaria de la persona, para guardar la compra en su día y no en el de Londres.';

-- Qué cuenta de Contas es cada tarjeta de Wallet, por el nombre que manda el iPhone.
create table public.wallet_cards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  account_id uuid not null references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, name)
);
create index wallet_cards_account_idx on public.wallet_cards (account_id);

-- Pagos que llegaron pero les falta algo: la cuenta de una tarjeta nueva, el
-- monto, o lo que se cobró en la moneda de la cuenta. Al completarlos se borran
-- de aquí y pasan a movements.
create table public.wallet_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card text not null,
  merchant text,
  amount numeric(14, 2) check (amount > 0),
  currency text,
  date date not null,
  created_at timestamptz not null default now()
);
comment on column public.wallet_payments.currency is 'Solo si el iPhone la dijo; vacía = la de la cuenta.';
create index wallet_payments_user_idx on public.wallet_payments (user_id, created_at);

alter table public.wallet_access enable row level security;
create policy "Users can view their own wallet access" on public.wallet_access for select using (auth.uid() = user_id);
create policy "Users can insert their own wallet access" on public.wallet_access for insert with check (auth.uid() = user_id);
create policy "Users can delete their own wallet access" on public.wallet_access for delete using (auth.uid() = user_id);
-- La clave siempre la inventa la base: nadie puede escribir una fácil de adivinar.
grant select, insert (timezone), delete on public.wallet_access to authenticated;

alter table public.wallet_cards enable row level security;
create policy "Users can view their own wallet cards" on public.wallet_cards for select using (auth.uid() = user_id);
create policy "Users can insert their own wallet cards" on public.wallet_cards for insert with check (auth.uid() = user_id);
create policy "Users can update their own wallet cards" on public.wallet_cards for update using (auth.uid() = user_id);
create policy "Users can delete their own wallet cards" on public.wallet_cards for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.wallet_cards to authenticated;

alter table public.wallet_payments enable row level security;
create policy "Users can view their own wallet payments" on public.wallet_payments for select using (auth.uid() = user_id);
create policy "Users can delete their own wallet payments" on public.wallet_payments for delete using (auth.uid() = user_id);
grant select, delete on public.wallet_payments to authenticated;

-- Lee el monto como lo escribe el iPhone: "$1,250.50", "MX$85", "1.250,50 €".
-- El último separador es decimal solo si le siguen una o dos cifras. Devuelve
-- null si no hay un monto claro.
create function public.parse_wallet_amount(p_text text) returns numeric
language sql immutable
set search_path = ''
as $$
  select case
    when p_text ~ '[-−]' or digits !~ '^[0-9][0-9.,]{0,15}$' then null
    when digits ~ '[.,][0-9]{1,2}$' then nullif(
      (regexp_replace(regexp_replace(digits, '[.,][0-9]{1,2}$', ''), '[.,]', '', 'g')
        || '.' || substring(digits from '[0-9]{1,2}$'))::numeric, 0)
    else nullif(regexp_replace(digits, '[.,]', '', 'g')::numeric, 0)
  end
  from (select btrim(regexp_replace(p_text, '[^0-9.,]', '', 'g'), '.,') as digits) as clean
$$;

-- La moneda, si el texto la dice. "$" solo no la dice: puede ser peso o dólar.
create function public.parse_wallet_currency(p_text text) returns text
language sql immutable
set search_path = ''
as $$
  select case
    when p_text ~* 'MX\$' then 'MXN'
    when p_text ~* 'US\$' then 'USD'
    when p_text like '%€%' then 'EUR'
    when p_text like '%£%' then 'GBP'
    -- Un código de tres letras pegado al número: "USD 10.00" o "10.00 USD".
    else coalesce(
      substring(p_text from '^([A-Z]{3})[^0-9A-Za-z]*[0-9]'),
      substring(p_text from '[0-9][^0-9A-Za-z]*([A-Z]{3})$')
    )
  end
$$;

-- Guarda el gasto con la categoría que la persona le puso la última vez a ese comercio.
create function public.add_wallet_movement(
  p_user_id uuid, p_account_id uuid, p_merchant text, p_amount numeric, p_date date
) returns void
language sql
set search_path = ''
as $$
  insert into public.movements (user_id, account_id, category_id, type, description, amount, date)
  values (
    p_user_id,
    p_account_id,
    (
      select m.category_id from public.movements m
      where m.user_id = p_user_id and m.type = 'gasto' and m.category_id is not null
        and lower(m.description) = lower(p_merchant)
      order by m.date desc, m.created_at desc
      limit 1
    ),
    'gasto', p_merchant, p_amount, p_date
  )
$$;

-- Con este tipo, PostgREST deja que la función escoja el formato de la respuesta. Aquí es
-- texto simple en vez de JSON, para que Atajos muestre la frase sin comillas.
create domain public."*/*" as text;

-- La llama el iPhone, sin sesión: la clave dice de quién es el pago. Los nombres
-- de los parámetros van en español porque la persona los escribe en Atajos.
-- Contesta con una frase, que Atajos muestra como notificación.
create function public.register_wallet_payment(
  clave text, monto text default '', comercio text default '', tarjeta text default ''
) returns public."*/*"
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner public.wallet_access;
  account public.accounts;
  v_card text := left(btrim(coalesce(tarjeta, '')), 120);
  v_merchant text := nullif(left(btrim(coalesce(comercio, '')), 120), '');
  v_text text := btrim(coalesce(monto, ''));
  v_amount numeric := public.parse_wallet_amount(v_text);
  v_currency text := public.parse_wallet_currency(v_text);
  v_date date;
begin
  perform set_config('response.headers', '[{"Content-Type": "text/plain; charset=utf-8"}]', true);

  update public.wallet_access set last_received_at = now() where key = lower(btrim(clave)) returning * into owner;
  if not found then
    return 'Contas no reconoce la clave. Cópiala de nuevo desde la app.';
  end if;

  -- Al probar el atajo a mano no hay ninguna compra.
  if v_text = '' and v_card = '' and v_merchant is null then
    return 'Contas está conectada. Tus próximos pagos se anotarán solos.';
  end if;

  v_date := (now() at time zone owner.timezone)::date;
  select a.* into account
  from public.wallet_cards c join public.accounts a on a.id = c.account_id and a.user_id = c.user_id
  where c.user_id = owner.user_id and c.name = v_card;

  if account.id is null or v_amount is null or v_currency <> account.currency then
    insert into public.wallet_payments (user_id, card, merchant, amount, currency, date)
    values (owner.user_id, v_card, v_merchant, v_amount, v_currency, v_date);
    return 'Pago recibido. Abre Contas para completarlo.';
  end if;

  perform public.add_wallet_movement(owner.user_id, account.id, v_merchant, v_amount, v_date);
  return 'Anotado: ' || coalesce(v_merchant || ', ', '') || v_text || ' en ' || account.name;
end;
$$;

-- Completa un pago y recuerda la cuenta de su tarjeta. Los demás pagos de esa
-- tarjeta a los que no les falte nada más se anotan de una vez. Devuelve cuántos anotó.
create function public.settle_wallet_payment(p_payment_id uuid, p_account_id uuid, p_amount numeric) returns integer
language plpgsql
set search_path = ''
as $$
declare
  payment public.wallet_payments;
  account public.accounts;
  settled integer := 1;
begin
  -- Con los permisos de quien llama: si la cuenta es de otra persona, no aparece.
  select * into account from public.accounts where id = p_account_id;
  if not found then
    raise exception 'Esa cuenta ya no existe' using errcode = 'PT409';
  end if;
  delete from public.wallet_payments where id = p_payment_id returning * into payment;
  if not found then
    raise exception 'Ese pago ya estaba anotado' using errcode = 'PT409';
  end if;

  insert into public.wallet_cards (user_id, name, account_id) values (payment.user_id, payment.card, account.id)
  on conflict (user_id, name) do update set account_id = excluded.account_id;
  perform public.add_wallet_movement(payment.user_id, account.id, payment.merchant, p_amount, payment.date);

  for payment in
    delete from public.wallet_payments
    where card = payment.card and amount is not null and coalesce(currency, account.currency) = account.currency
    returning *
  loop
    perform public.add_wallet_movement(payment.user_id, account.id, payment.merchant, payment.amount, payment.date);
    settled := settled + 1;
  end loop;
  return settled;
end;
$$;

revoke execute on function public.parse_wallet_amount(text) from public, anon;
revoke execute on function public.parse_wallet_currency(text) from public, anon;
revoke execute on function public.add_wallet_movement(uuid, uuid, text, numeric, date) from public, anon;
revoke execute on function public.settle_wallet_payment(uuid, uuid, numeric) from public, anon;
revoke execute on function public.register_wallet_payment(text, text, text, text) from public;
grant execute on function public.add_wallet_movement(uuid, uuid, text, numeric, date) to authenticated;
grant execute on function public.settle_wallet_payment(uuid, uuid, numeric) to authenticated;
grant execute on function public.register_wallet_payment(text, text, text, text) to anon;
