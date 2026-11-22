-- KuittiVelho: profiilit, yrityslisenssitilaukset, RLS ja palvelinpuolen kiintiö.
-- Aja tiedosto Supabasen SQL-editorissa. Uusinta-ajo lisää pakettisarakkeet,
-- license_orders-taulun ja korvaa kiintiöfunktiot (kokeilu 30 kuittia / 7 pv, lib/plans.ts).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  company_name text,
  business_id text,
  receipts_used integer not null default 0,
  is_pro boolean not null default false,
  plan text not null default 'trial',
  quota_month text,
  stripe_customer_id text,
  subscription_status text not null default 'free',
  created_at timestamptz not null default now(),
  constraint profiles_receipts_used_nonnegative check (receipts_used >= 0),
  constraint profiles_plan_known check (plan in ('trial', 'pienyrittaja', 'yrittaja', 'pro')),
  constraint profiles_subscription_status_len check (char_length(subscription_status) between 1 and 32)
);

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists company_name text;
alter table public.profiles add column if not exists business_id text;
alter table public.profiles add column if not exists receipts_used integer not null default 0;
alter table public.profiles add column if not exists is_pro boolean not null default false;
alter table public.profiles add column if not exists plan text not null default 'trial';
alter table public.profiles add column if not exists quota_month text;
alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists subscription_status text not null default 'free';
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles drop constraint if exists profiles_plan_known;
alter table public.profiles
  add constraint profiles_plan_known check (plan in ('trial', 'pienyrittaja', 'yrittaja', 'pro'));

alter table public.profiles drop constraint if exists profiles_company_name_len;
alter table public.profiles
  add constraint profiles_company_name_len check (company_name is null or char_length(company_name) between 1 and 160);
alter table public.profiles drop constraint if exists profiles_business_id_format;
alter table public.profiles
  add constraint profiles_business_id_format check (business_id is null or business_id ~ '^[0-9]{7}-[0-9]$');

update public.profiles
set plan = 'pro'
where is_pro = true and plan = 'trial';

create unique index if not exists profiles_stripe_customer_id_key
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;

create index if not exists profiles_created_at_idx
  on public.profiles (created_at desc);

comment on table public.profiles is
  'Käyttäjäprofiili. Laskutus- ja kiintiökenttiä päivittää vain palvelinrooli.';

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can delete own profile" on public.profiles;
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Ei insert-, update- tai delete-käytäntöjä kirjautuneelle roolille.
-- Selain ei siis voi muuttaa is_pro-, plan-, receipts_used- tai subscription_status-kenttiä.

create or replace function public.protect_profile_billing_columns()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  jwt_role text := coalesce(auth.role(), '');
begin
  -- Palvelinavain saa päivittää laskutuskentät. Tietokannan omistaja saa tehdä
  -- saman ilman JWT:tä (migraatiot ja triggerit). Kirjautuneen käyttäjän JWT
  -- ei kelpaa, vaikka lause ajetaan security definer -funktion sisällä.
  if jwt_role = 'service_role' then
    return new;
  end if;

  if jwt_role = '' and current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if new.is_pro is distinct from old.is_pro
     or new.receipts_used is distinct from old.receipts_used
     or new.plan is distinct from old.plan
     or new.quota_month is distinct from old.quota_month
     or new.subscription_status is distinct from old.subscription_status
     or new.stripe_customer_id is distinct from old.stripe_customer_id
     or new.id is distinct from old.id then
    raise exception 'billing fields are immutable for this role'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_billing_columns on public.profiles;
create trigger protect_profile_billing_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_billing_columns();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    nullif(
      btrim(
        coalesce(
          new.raw_user_meta_data ->> 'full_name',
          new.raw_user_meta_data ->> 'name',
          ''
        )
      ),
      ''
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.sync_profile_identity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set
    email = new.email,
    full_name = coalesce(
      nullif(
        btrim(
          coalesce(
            new.raw_user_meta_data ->> 'full_name',
            new.raw_user_meta_data ->> 'name',
            ''
          )
        ),
        ''
      ),
      full_name
    )
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email, raw_user_meta_data on auth.users
  for each row
  execute function public.sync_profile_identity();

create or replace function public.consume_receipt_credit(profile_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_row public.profiles%rowtype;
  effective_plan text;
  month_key text;
  period_used integer;
  period_limit integer;
  updated_count integer;
begin
  select *
  into current_row
  from public.profiles
  where id = profile_id
  for update;

  if not found then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'missing',
      'receipts_used', 0,
      'is_pro', false,
      'plan', 'trial'
    );
  end if;

  if current_row.is_pro and current_row.plan in ('pienyrittaja', 'yrittaja', 'pro') then
    effective_plan := current_row.plan;
  elsif current_row.is_pro then
    effective_plan := 'pro';
  else
    effective_plan := 'trial';
  end if;

  month_key := to_char(now() at time zone 'Europe/Helsinki', 'YYYY-MM');
  period_used := current_row.receipts_used;

  if effective_plan in ('pienyrittaja', 'yrittaja')
     and current_row.quota_month is distinct from month_key then
    period_used := 0;
  end if;

  if effective_plan = 'trial' then
    if current_row.created_at + interval '7 days' <= now() then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'trial_expired',
        'receipts_used', period_used,
        'is_pro', false,
        'plan', 'trial'
      );
    end if;
    period_limit := 30;
  elsif effective_plan = 'pienyrittaja' then
    period_limit := 200;
  elsif effective_plan = 'yrittaja' then
    period_limit := 500;
  else
    period_limit := null;
  end if;

  if period_limit is not null and period_used >= period_limit then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'limit',
      'receipts_used', period_used,
      'is_pro', current_row.is_pro,
      'plan', effective_plan
    );
  end if;

  update public.profiles
  set
    receipts_used = period_used + 1,
    quota_month = case
      when effective_plan in ('pienyrittaja', 'yrittaja') then month_key
      else quota_month
    end
  where id = profile_id
  returning receipts_used
  into updated_count;

  return jsonb_build_object(
    'allowed', true,
    'reason', 'ok',
    'receipts_used', updated_count,
    'is_pro', current_row.is_pro,
    'plan', effective_plan
  );
end;
$$;

create or replace function public.refund_receipt_credit(profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set receipts_used = greatest(receipts_used - 1, 0)
  where id = profile_id;
end;
$$;

create or replace function public.admin_receipt_total()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(receipts_used), 0)::bigint
  from public.profiles;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.sync_profile_identity() from public, anon, authenticated;
revoke all on function public.protect_profile_billing_columns() from public, anon, authenticated;
revoke all on function public.consume_receipt_credit(uuid) from public, anon, authenticated;
revoke all on function public.refund_receipt_credit(uuid) from public, anon, authenticated;
revoke all on function public.admin_receipt_total() from public, anon, authenticated;

grant execute on function public.consume_receipt_credit(uuid) to service_role;
grant execute on function public.refund_receipt_credit(uuid) to service_role;
grant execute on function public.admin_receipt_total() to service_role;

-- Yrityslisenssin laskutilaukset. Selain ei kirjoita eikä lue taulua.
create table if not exists public.license_orders (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  business_id text not null,
  contact_name text,
  contact_email text not null,
  billing_method text not null default 'email',
  einvoice_address text,
  operator_code text,
  reference text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  activated_at timestamptz,
  profile_id uuid references public.profiles (id) on delete set null,
  constraint license_orders_company_len check (char_length(btrim(company_name)) between 2 and 160),
  constraint license_orders_business_id_format check (business_id ~ '^[0-9]{7}-[0-9]$'),
  constraint license_orders_contact_name_len check (
    contact_name is null or char_length(btrim(contact_name)) between 2 and 80
  ),
  constraint license_orders_email_len check (char_length(contact_email) between 3 and 254),
  constraint license_orders_email_format check (contact_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  constraint license_orders_billing_method_known check (billing_method in ('email', 'einvoice')),
  constraint license_orders_einvoice_len check (
    einvoice_address is null or char_length(btrim(einvoice_address)) between 1 and 80
  ),
  constraint license_orders_operator_len check (
    operator_code is null or char_length(btrim(operator_code)) between 1 and 40
  ),
  constraint license_orders_reference_len check (
    reference is null or char_length(btrim(reference)) between 1 and 200
  ),
  constraint license_orders_status_known check (status in ('pending', 'invoiced', 'activated'))
);

alter table public.license_orders add column if not exists contact_name text;
alter table public.license_orders add column if not exists billing_method text not null default 'email';
alter table public.license_orders add column if not exists operator_code text;
alter table public.license_orders add column if not exists reference text;

alter table public.license_orders drop constraint if exists license_orders_contact_name_len;
alter table public.license_orders
  add constraint license_orders_contact_name_len
  check (contact_name is null or char_length(btrim(contact_name)) between 2 and 80);

alter table public.license_orders drop constraint if exists license_orders_billing_method_known;
alter table public.license_orders
  add constraint license_orders_billing_method_known
  check (billing_method in ('email', 'einvoice'));

alter table public.license_orders drop constraint if exists license_orders_operator_len;
alter table public.license_orders
  add constraint license_orders_operator_len
  check (operator_code is null or char_length(btrim(operator_code)) between 1 and 40);

alter table public.license_orders drop constraint if exists license_orders_reference_len;
alter table public.license_orders
  add constraint license_orders_reference_len
  check (reference is null or char_length(btrim(reference)) between 1 and 200);

alter table public.license_orders drop constraint if exists license_orders_status_known;
alter table public.license_orders
  add constraint license_orders_status_known
  check (status in ('pending', 'invoiced', 'activated'));

create index if not exists license_orders_created_at_idx
  on public.license_orders (created_at desc);

create index if not exists license_orders_contact_email_idx
  on public.license_orders (lower(contact_email));

comment on table public.license_orders is
  'Yrityslisenssin laskutilaukset. Vain palvelinrooli lisää ja lukee rivejä.';

alter table public.license_orders enable row level security;
alter table public.license_orders force row level security;

-- Ei storage-bucketia: kuitit käsitellään vain pyynnön muistissa, eikä tiedostoja tallenneta.

revoke all on table public.license_orders from public, anon, authenticated;
grant all on table public.license_orders to service_role;

drop policy if exists "Deny browser access to license orders" on public.license_orders;
create policy "Deny browser access to license orders"
  on public.license_orders
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "Service role manages license orders" on public.license_orders;
create policy "Service role manages license orders"
  on public.license_orders
  for all
  to service_role
  using (true)
  with check (true);

-- Kirjautunut saa lukea vain oman rivinsä käyttöön tarvittavat sarakkeet.
-- Laskutustunnusta, kiintiökuukautta ja tilauksen raakatilaa ei myönnetä selaimelle.
revoke select on table public.profiles from anon, authenticated;
grant select (
  id,
  email,
  full_name,
  company_name,
  business_id,
  receipts_used,
  is_pro,
  plan,
  created_at
) on table public.profiles to authenticated;

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  constraint newsletter_subscribers_email_len check (char_length(email) between 3 and 254),
  constraint newsletter_subscribers_email_format check (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

create unique index if not exists newsletter_subscribers_email_key
  on public.newsletter_subscribers (email);

alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_subscribers force row level security;

revoke all on table public.newsletter_subscribers from public, anon, authenticated;
grant all on table public.newsletter_subscribers to service_role;

drop policy if exists "Deny browser access to newsletter" on public.newsletter_subscribers;
create policy "Deny browser access to newsletter"
  on public.newsletter_subscribers
  for all
  to anon, authenticated
  using (false)
  with check (false);

comment on table public.newsletter_subscribers is
  'Uutiskirjeen osoitteet. Selain ei lue eikä kirjoita taulua. Peruutus merkitään unsubscribed_at-sarakkeeseen.';

notify pgrst, 'reload schema';
