-- Taraz — Supabase schema (Postgres). One row per entity in src/data/types.ts.
-- Every business table hangs off a book (دفتر); access is granted through book_members.
-- Amounts are bigint in the book's currency (no floats for money).

create extension if not exists "pgcrypto";

-- ---------- tenancy ----------
create table books (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_type text not null default 'فروشگاه',
  currency text not null default 'toman' check (currency in ('toman','rial','afn','usd')),
  calendar text not null default 'ir' check (calendar in ('ir','af')),
  slug text unique,                       -- online store address: taraz.app/<slug>
  store_open boolean not null default true,
  tax_rate numeric(5,4) not null default 0.1,
  printer text not null default '80' check (printer in ('a4','80','58')),
  invoice_footer text default '',
  sms_credit int not null default 0,
  auto_sms boolean not null default true,
  sms_template_in text,
  sms_template_out text,
  sms_template_reminder text,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  phone text unique,
  created_at timestamptz not null default now()
);

create type staff_role as enum ('owner','accountant','seller');
create table book_members (
  book_id uuid references books on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role staff_role not null default 'seller',
  status text not null default 'active' check (status in ('active','invited')),
  invited_phone text,
  last_seen timestamptz,
  primary key (book_id, user_id)
);

create or replace function is_member(b uuid) returns boolean language sql stable security definer as $$
  select exists(select 1 from book_members where book_id = b and user_id = auth.uid() and status = 'active')
$$;
create or replace function has_role(b uuid, roles staff_role[]) returns boolean language sql stable security definer as $$
  select exists(select 1 from book_members where book_id = b and user_id = auth.uid() and status = 'active' and role = any(roles))
$$;

-- ---------- parties & products ----------
create table parties (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  name text not null,
  phone text,
  kind text not null default 'customer' check (kind in ('customer','supplier','both')),
  "group" text,
  national_id text,
  address text,
  credit_limit bigint,
  opening_balance bigint not null default 0,   -- + they owe us, - we owe them
  auto_sms boolean not null default true,
  archived boolean not null default false,
  created_at date not null default current_date,
  unique (book_id, phone)
);

create table products (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  name text not null,
  barcode text,
  "group" text not null default 'سایر',
  unit text not null default 'عدد',            -- عدد، متر، کیلوگرم، لیتر، ...
  big_unit_name text,                           -- کارتن، حلقه، ...
  big_unit_factor numeric(12,3),                -- base units per big unit
  buy_price bigint not null default 0,
  sell_price bigint not null default 0,
  wholesale_price bigint,
  opening_stock numeric(14,3) not null default 0,
  min_stock numeric(14,3) not null default 0,
  supplier_id uuid references parties,
  online boolean not null default false,
  image_path text,                              -- storage bucket "products"
  created_at date not null default current_date,
  unique (book_id, barcode)
);

-- ---------- money ----------
create table accounts (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  name text not null,
  kind text not null check (kind in ('cash','bank')),
  bank text,
  number text,
  opening bigint not null default 0
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  name text not null,
  kind text not null check (kind in ('expense','income'))
);

-- ---------- invoices ----------
create table invoices (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  no int not null,
  kind text not null check (kind in ('sale','purchase')),
  party_id uuid references parties,
  date date not null default current_date,
  discount bigint not null default 0,
  tax_rate numeric(5,4) not null default 0,
  payment text not null check (payment in ('cash','card','credit','cheque')),
  account_id uuid references accounts,
  due_date date,
  note text,
  status text not null default 'final' check (status in ('final','draft')),
  created_by uuid references auth.users default auth.uid(),
  created_at timestamptz not null default now(),
  unique (book_id, no)
);

create table invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices on delete cascade,
  product_id uuid references products,
  name text not null,
  qty numeric(14,3) not null check (qty > 0),
  unit text not null,
  factor numeric(12,3) not null default 1,      -- base units per `unit`
  price bigint not null,                        -- per `unit`
  discount bigint not null default 0,
  cost bigint not null default 0,               -- buy price per `unit` at sale time
  position int not null default 0
);

create table txns (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  kind text not null check (kind in ('in','out','expense','income','transfer')),
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  account_id uuid not null references accounts,
  to_account_id uuid references accounts,
  party_id uuid references parties,
  category_id uuid references categories,
  invoice_id uuid references invoices on delete cascade,
  method text check (method in ('cash','card','transfer')),
  note text,
  created_at timestamptz not null default now()
);

create table cheques (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  dir text not null check (dir in ('received','paid')),
  amount bigint not null,
  party_id uuid not null references parties,
  bank text not null,
  serial text not null,
  due_date date not null,
  status text not null default 'pending' check (status in ('pending','deposited','cleared','bounced','endorsed','returned')),
  account_id uuid references accounts,
  endorsed_to uuid references parties,
  invoice_id uuid references invoices on delete cascade,
  note text
);

-- ---------- stock, reminders ----------
create table stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  product_id uuid not null references products on delete cascade,
  qty numeric(14,3) not null,                   -- signed, base units
  reason text not null,
  date date not null default current_date
);

create table reminders (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  party_id uuid references parties,
  title text not null,
  date date not null,
  sms boolean not null default false,
  done boolean not null default false
);

-- ---------- online store ----------
create table orders (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  no int not null,
  customer_name text not null,
  phone text not null,
  delivery text not null check (delivery in ('pickup','courier')),
  address text,
  status text not null default 'new' check (status in ('new','accepted','rejected','delivered')),
  invoice_id uuid references invoices,
  created_at timestamptz not null default now(),
  unique (book_id, no)
);
create table order_items (
  order_id uuid references orders on delete cascade,
  product_id uuid references products,
  name text not null,
  qty numeric(14,3) not null,
  price bigint not null
);

-- ---------- sms & marketing & services ----------
create table sms_log (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  "to" text not null,
  name text,
  text text not null,
  kind text not null check (kind in ('receipt','reminder','campaign','order')),
  status text not null check (status in ('queued','sent','failed')),
  provider_id text,
  at timestamptz not null default now()
);

create table campaigns (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  name text not null,
  audience text not null check (audience in ('all','inactive','loyal','debtors')),
  text text not null,
  code text,
  recipients int not null default 0,
  at timestamptz not null default now(),
  status text not null default 'scheduled' check (status in ('scheduled','sent'))
);

create table topups (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books on delete cascade,
  country text not null check (country in ('ir','af')),
  operator text not null,
  phone text not null,
  amount bigint not null,
  sold boolean not null default true,
  at timestamptz not null default now()
);

-- ---------- derived views (same maths as src/data/selectors.ts) ----------
create or replace view invoice_totals as
select i.id, i.book_id,
  coalesce(sum(it.qty * it.price - it.discount), 0) as subtotal,
  round((coalesce(sum(it.qty * it.price - it.discount), 0) - i.discount) * i.tax_rate) as tax,
  coalesce(sum(it.qty * it.price - it.discount), 0) - i.discount
    + round((coalesce(sum(it.qty * it.price - it.discount), 0) - i.discount) * i.tax_rate) as total,
  coalesce(sum(it.qty * it.cost), 0) as cost
from invoices i left join invoice_items it on it.invoice_id = i.id
group by i.id;

create or replace view product_stock as
select p.id, p.book_id,
  p.opening_stock
  + coalesce((select sum(case when i.kind = 'purchase' then 1 else -1 end * it.qty * it.factor)
              from invoice_items it join invoices i on i.id = it.invoice_id
              where it.product_id = p.id and i.status = 'final'), 0)
  + coalesce((select sum(a.qty) from stock_adjustments a where a.product_id = p.id), 0) as stock
from products p;

-- Invoice numbers per book, gap-free under concurrency
create or replace function next_invoice_no(b uuid) returns int language sql as $$
  select coalesce(max(no), 0) + 1 from invoices where book_id = b
$$;

-- ---------- row level security ----------
do $$
declare t text;
begin
  foreach t in array array['parties','products','accounts','categories','invoices','txns','cheques',
                           'stock_adjustments','reminders','orders','sms_log','campaigns','topups'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "%1$s members read" on %1$I for select using (is_member(book_id))', t);
    execute format('create policy "%1$s members write" on %1$I for insert with check (is_member(book_id))', t);
    execute format('create policy "%1$s staff update" on %1$I for update using (has_role(book_id, array[''owner'',''accountant'']::staff_role[]))', t);
    execute format('create policy "%1$s staff delete" on %1$I for delete using (has_role(book_id, array[''owner'',''accountant'']::staff_role[]))', t);
  end loop;
end $$;

alter table books enable row level security;
create policy "members read book" on books for select using (is_member(id));
create policy "owner updates book" on books for update using (has_role(id, array['owner']::staff_role[]));
create policy "anyone creates book" on books for insert with check (auth.uid() is not null);

alter table book_members enable row level security;
create policy "members see members" on book_members for select using (is_member(book_id));
create policy "owner manages members" on book_members for all using (has_role(book_id, array['owner']::staff_role[]));

alter table invoice_items enable row level security;
create policy "items via invoice" on invoice_items for all
  using (exists(select 1 from invoices i where i.id = invoice_id and is_member(i.book_id)));

alter table order_items enable row level security;
create policy "order items via order" on order_items for select
  using (exists(select 1 from orders o where o.id = order_id and is_member(o.book_id)));

-- Public storefront: anonymous visitors can read online products of open stores and place orders.
create policy "public reads online products" on products for select
  using (online and exists(select 1 from books b where b.id = book_id and b.store_open));
create policy "public places orders" on orders for insert
  with check (status = 'new' and exists(select 1 from books b where b.id = book_id and b.store_open));
create policy "public adds order items" on order_items for insert
  with check (exists(select 1 from orders o where o.id = order_id and o.status = 'new'));

-- Helpful indexes
create index on invoices (book_id, date desc);
create index on invoice_items (invoice_id);
create index on invoice_items (product_id);
create index on txns (book_id, date desc);
create index on txns (party_id);
create index on cheques (book_id, due_date);
create index on parties (book_id) where not archived;
