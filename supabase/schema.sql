-- Perennis members website: run once in Supabase > SQL Editor.
-- Safe to run again.

-- 1. Website tables -------------------------------------------------------

create table if not exists public.members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  phone       text not null default '',
  role        text not null default 'member' check (role in ('member', 'admin')),
  status      text not null default 'pending'
              check (status in ('pending', 'active', 'expired', 'blocked')),
  paid_until  date,
  created_at  timestamptz not null default now()
);

create table if not exists public.payments (
  id           bigserial primary key,
  user_id      uuid not null references public.members (user_id) on delete cascade,
  method       text not null check (method in ('usdt', 'bank')),
  amount       numeric(14, 2) not null,
  currency     text not null,
  reference    text not null,
  note         text not null default '',
  status       text not null default 'submitted'
               check (status in ('submitted', 'approved', 'rejected')),
  days         integer,
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz,
  reviewed_by  uuid references public.members (user_id)
);
create index if not exists payments_status_idx on public.payments (status, created_at);
create index if not exists payments_user_idx on public.payments (user_id, created_at);

create table if not exists public.site_settings (
  key    text primary key,
  value  text not null default ''
);

insert into public.site_settings (key, value) values
  ('plan_name', 'Perennis bundle: football and basketball'),
  ('plan_days', '30'),
  ('price_ngn', ''),
  ('price_usdt', ''),
  ('usdt_network', 'TRC20'),
  ('usdt_address', ''),
  ('bank_name', ''),
  ('account_name', 'Perennis Fons Holdings Limited'),
  ('account_number', ''),
  ('results_start_date', '')
on conflict (key) do nothing;

-- The bot creates booking_codes itself; create it here too so the site
-- works before the bot's first run with booking codes.
create table if not exists public.booking_codes (
  id               serial primary key,
  prediction_date  varchar(10) not null,
  board_type       varchar(40) not null,
  bookmaker        varchar(20) not null default 'SportyBet',
  legs             integer not null,
  code             varchar(20) not null,
  url              varchar(200) not null,
  created_at       timestamptz default now()
);
create index if not exists ix_booking_codes_prediction_date on public.booking_codes (prediction_date);
create index if not exists ix_booking_codes_board_type on public.booking_codes (board_type);

-- 1b. Version 2: plans, payment receipts, login protection -------------

alter table public.members add column if not exists plan text not null default 'both';
alter table public.payments add column if not exists plan text not null default 'both';
alter table public.payments add column if not exists proof_path text;
alter table public.payments alter column reference set default '';

create table if not exists public.auth_attempts (
  id       bigserial primary key,
  kind     text not null,          -- login_failed | reset | signup
  email    text not null default '',
  address  text not null default '',
  at       timestamptz not null default now()
);
create index if not exists auth_attempts_lookup on public.auth_attempts (kind, at);
-- Old attempts are not needed: clear anything older than a day.
delete from public.auth_attempts where at < now() - interval '1 day';

insert into public.site_settings (key, value) values
  ('price_ngn_both', ''), ('price_usdt_both', ''),
  ('price_ngn_football', ''), ('price_usdt_football', ''),
  ('price_ngn_basketball', ''), ('price_usdt_basketball', ''),
  ('telegram_url', ''), ('results_start_date', '')
on conflict (key) do nothing;

-- Private storage for proof-of-payment receipts (images and PDFs, 5 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880,
        array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

-- 2. Lock everything away from the public API ---------------------------
-- The site's anon key is public (it sits in every visitor's browser).
-- Supabase's Data API lets that key read any table in "public" that has
-- no row level security. Without this step anyone could read every pick
-- for free. The bot and the website connect with DATABASE_URL as the
-- table owner, so they are not affected.

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- 3. Make yourself admin (after you sign up on the site) -----------------
-- update public.members set role = 'admin', status = 'active',
--   paid_until = '2099-12-31' where email = 'you@example.com';
