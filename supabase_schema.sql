-- KuittiVelho: profiilit, RLS ja palvelinpuolen kiintiö.
-- Aja tämä Supabasen SQL-editorissa kerran tyhjään projektiin.
-- FREE_RECEIPT_LIMIT = 5 (lib/constants.ts)

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  receipts_used integer not null default 0,
  is_pro boolean not null default false,
  stripe_customer_id text,
  subscription_status text not null default 'free',
  created_at timestamptz not null default now(),
  constraint profiles_receipts_used_nonnegative check (receipts_used >= 0),
  constraint profiles_subscription_status_len check (char_length(subscription_status) between 1 and 32)
);

create unique index if not exists profiles_stripe_customer_id_key
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;

create index if not exists profiles_created_at_idx
  on public.profiles (created_at desc);

comment on table public.profiles is
  'Käyttäjäprofiili. Laskutus- ja kiintiökenttiä päivittää vain palvelinrooli.';

alter table public.profiles enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Ei insert-, update- tai delete-käytäntöjä kirjautuneelle roolille.
-- Selain ei siis voi muuttaa is_pro-, receipts_used- tai subscription_status-kenttiä.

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
  updated_count integer;
  updated_pro boolean;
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
      'is_pro', false
    );
  end if;

  if current_row.is_pro or current_row.receipts_used < 5 then
    update public.profiles
    set receipts_used = receipts_used + 1
    where id = profile_id
    returning receipts_used, is_pro
    into updated_count, updated_pro;

    return jsonb_build_object(
      'allowed', true,
      'reason', 'ok',
      'receipts_used', updated_count,
      'is_pro', updated_pro
    );
  end if;

  return jsonb_build_object(
    'allowed', false,
    'reason', 'limit',
    'receipts_used', current_row.receipts_used,
    'is_pro', current_row.is_pro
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
