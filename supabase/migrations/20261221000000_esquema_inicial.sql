-- Esquema de Contas tal como estaba en Supabase el 21 de diciembre de 2026.
-- Hasta entonces se había creado a mano; esta migración lo deja escrito para
-- poder reconstruir la base desde cero. En producción ya existe: no se corre ahí.

create type public.account_type as enum ('debito', 'credito', 'ahorro', 'efectivo', 'nomina', 'inversion');

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  bank text,
  type public.account_type not null default 'debito',
  color text not null default '#817768',
  initial_balance numeric(14, 2) not null default 0,
  currency text not null default 'MXN',
  created_at timestamptz not null default now(),
  position integer not null default 0,
  credit_limit numeric(14, 2)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  type text not null check (type in ('ingreso', 'gasto')),
  color text not null default '#817768',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category_id)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  target_date date,
  color text not null default '#6F8E72',
  created_at timestamptz not null default now()
);

-- Positivo: se aparta dinero. Negativo: se retira.
create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  amount numeric(14, 2) not null check (amount <> 0),
  date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  account_id uuid references public.accounts (id) on delete set null
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  frequency text not null check (frequency in ('semanal', 'quincenal', 'mensual', 'anual')),
  next_payment_date date not null,
  account_id uuid not null references public.accounts (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  color text not null default '#8A9AA5',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  currency text not null default 'MXN'
);

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  total_amount numeric(14, 2) not null check (total_amount > 0),
  interest_rate numeric(5, 2),
  monthly_payment numeric(14, 2) not null check (monthly_payment > 0),
  next_due_date date not null,
  account_id uuid not null references public.accounts (id) on delete cascade,
  color text not null default '#A7645C',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  debt_id uuid not null references public.debts (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  date date not null default current_date,
  created_at timestamptz not null default now()
);

-- El monto es positivo, salvo en un ajuste, que lleva su signo.
create table public.movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  transfer_account_id uuid references public.accounts (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  type text not null check (type in ('ingreso', 'gasto', 'transferencia', 'ajuste')),
  description text,
  amount numeric(14, 2) not null check (amount <> 0),
  date date not null default current_date,
  created_at timestamptz not null default now(),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  debt_id uuid references public.debts (id) on delete set null
);

create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  currency text not null default 'MXN',
  language text not null default 'es',
  theme text not null default 'claro',
  updated_at timestamptz not null default now()
);

-- Las vistas usan security_invoker para respetar los permisos de quien consulta.
create view public.accounts_with_balance with (security_invoker = true) as
select
  a.id, a.user_id, a.name, a.bank, a.type, a.color, a.initial_balance, a.currency, a.created_at, a.position,
  a.initial_balance
    + coalesce(sum(case when m.type = 'ingreso' then m.amount end), 0)
    - coalesce(sum(case when m.type = 'gasto' then m.amount end), 0)
    - coalesce(sum(case when m.type = 'transferencia' and m.account_id = a.id then m.amount end), 0)
    + coalesce(sum(case when m.type = 'transferencia' and m.transfer_account_id = a.id then m.amount end), 0)
    + coalesce(sum(case when m.type = 'ajuste' then m.amount end), 0)
    - coalesce((select sum(gc.amount) from public.goal_contributions gc where gc.account_id = a.id), 0)
    as current_balance
from public.accounts a
left join public.movements m on m.account_id = a.id or m.transfer_account_id = a.id
group by a.id;

create view public.goals_with_progress with (security_invoker = true) as
select
  g.id, g.user_id, g.name, g.target_amount, g.target_date, g.color, g.created_at,
  coalesce(sum(gc.amount), 0) as current_amount
from public.goals g
left join public.goal_contributions gc on gc.goal_id = g.id
group by g.id;

create view public.debts_with_balance with (security_invoker = true) as
select
  d.id, d.user_id, d.name, d.total_amount, d.interest_rate, d.monthly_payment, d.next_due_date, d.account_id,
  d.color, d.active, d.created_at,
  d.total_amount - coalesce(sum(dp.amount), 0) as remaining_balance
from public.debts d
left join public.debt_payments dp on dp.debt_id = d.id
group by d.id;

-- Cada persona solo ve y cambia lo suyo.

alter table public.accounts enable row level security;
create policy "Users can view their own accounts" on public.accounts for select using (auth.uid() = user_id);
create policy "Users can insert their own accounts" on public.accounts for insert with check (auth.uid() = user_id);
create policy "Users can update their own accounts" on public.accounts for update using (auth.uid() = user_id);
create policy "Users can delete their own accounts" on public.accounts for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.accounts to authenticated;

alter table public.budgets enable row level security;
create policy "Users can view their own budgets" on public.budgets for select using (auth.uid() = user_id);
create policy "Users can insert their own budgets" on public.budgets for insert with check (auth.uid() = user_id);
create policy "Users can update their own budgets" on public.budgets for update using (auth.uid() = user_id);
create policy "Users can delete their own budgets" on public.budgets for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.budgets to authenticated;

alter table public.categories enable row level security;
create policy "Users can view their own categories" on public.categories for select using (auth.uid() = user_id);
create policy "Users can insert their own categories" on public.categories for insert with check (auth.uid() = user_id);
create policy "Users can update their own categories" on public.categories for update using (auth.uid() = user_id);
create policy "Users can delete their own categories" on public.categories for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.categories to authenticated;

alter table public.debt_payments enable row level security;
create policy "Users can view their own debt payments" on public.debt_payments for select using (auth.uid() = user_id);
create policy "Users can insert their own debt payments" on public.debt_payments for insert with check (auth.uid() = user_id);
grant select, insert on public.debt_payments to authenticated;

alter table public.debts enable row level security;
create policy "Users can view their own debts" on public.debts for select using (auth.uid() = user_id);
create policy "Users can insert their own debts" on public.debts for insert with check (auth.uid() = user_id);
create policy "Users can update their own debts" on public.debts for update using (auth.uid() = user_id);
create policy "Users can delete their own debts" on public.debts for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.debts to authenticated;

alter table public.goal_contributions enable row level security;
create policy "Users can view their own contributions" on public.goal_contributions for select using (auth.uid() = user_id);
create policy "Users can insert their own contributions" on public.goal_contributions for insert with check (auth.uid() = user_id);
create policy "Users can delete their own contributions" on public.goal_contributions for delete using (auth.uid() = user_id);
grant select, insert, delete on public.goal_contributions to authenticated;

alter table public.goals enable row level security;
create policy "Users can view their own goals" on public.goals for select using (auth.uid() = user_id);
create policy "Users can insert their own goals" on public.goals for insert with check (auth.uid() = user_id);
create policy "Users can update their own goals" on public.goals for update using (auth.uid() = user_id);
create policy "Users can delete their own goals" on public.goals for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.goals to authenticated;

alter table public.movements enable row level security;
create policy "Users can view their own movements" on public.movements for select using (auth.uid() = user_id);
create policy "Users can insert their own movements" on public.movements for insert with check (auth.uid() = user_id);
create policy "Users can update their own movements" on public.movements for update using (auth.uid() = user_id);
create policy "Users can delete their own movements" on public.movements for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.movements to authenticated;

alter table public.subscriptions enable row level security;
create policy "Users can view their own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);
create policy "Users can insert their own subscriptions" on public.subscriptions for insert with check (auth.uid() = user_id);
create policy "Users can update their own subscriptions" on public.subscriptions for update using (auth.uid() = user_id);
create policy "Users can delete their own subscriptions" on public.subscriptions for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.subscriptions to authenticated;

alter table public.user_settings enable row level security;
create policy "Users can view their own settings" on public.user_settings for select using (auth.uid() = user_id);
create policy "Users can insert their own settings" on public.user_settings for insert with check (auth.uid() = user_id);
create policy "Users can update their own settings" on public.user_settings for update using (auth.uid() = user_id);
grant select, insert, update on public.user_settings to authenticated;

grant select on public.accounts_with_balance, public.goals_with_progress, public.debts_with_balance to authenticated;
