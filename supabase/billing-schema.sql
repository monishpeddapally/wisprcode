-- Billing + metering schema. Run once in the Supabase SQL editor.
-- Server writes go through the SECRET (service role) key, which bypasses RLS;
-- users can only ever read their own rows.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_status text not null default 'active'
    check (plan_status in ('active', 'canceled', 'past_due')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- One row per user per billing period. Free tier uses the epoch sentinel
-- ('1970-01-01') as its single lifetime period.
create table if not exists public.usage_counters (
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start timestamptz not null,
  tokens_used bigint not null default 0 check (tokens_used >= 0),
  primary key (user_id, period_start)
);

-- Append-only request log for debugging/analytics. Not used for enforcement.
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('codegen', 'stt')),
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists usage_events_user_created
  on public.usage_events (user_id, created_at desc);

-- Auto-create a profile on signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic increment: closes the check-then-act race between concurrent requests.
create or replace function public.consume_tokens(
  p_user_id uuid, p_period_start timestamptz, p_tokens bigint
) returns bigint
language sql security definer set search_path = public
as $$
  insert into public.usage_counters (user_id, period_start, tokens_used)
  values (p_user_id, p_period_start, greatest(p_tokens, 0))
  on conflict (user_id, period_start)
  do update set tokens_used = usage_counters.tokens_used + greatest(excluded.tokens_used, 0)
  returning tokens_used;
$$;

-- PostgREST exposes public functions as RPC endpoints; this one is
-- SECURITY DEFINER and must only ever be called by the server.
revoke execute on function public.consume_tokens(uuid, timestamptz, bigint)
  from public, anon, authenticated;
grant execute on function public.consume_tokens(uuid, timestamptz, bigint)
  to service_role;

alter table public.profiles enable row level security;
alter table public.usage_counters enable row level security;
alter table public.usage_events enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (auth.uid() = user_id);

drop policy if exists "read own usage" on public.usage_counters;
create policy "read own usage" on public.usage_counters
  for select using (auth.uid() = user_id);

drop policy if exists "read own events" on public.usage_events;
create policy "read own events" on public.usage_events
  for select using (auth.uid() = user_id);
-- Deliberately NO insert/update policies: only the service role writes.

-- Backfill: users created before this script ran still get a profile.
insert into public.profiles (user_id)
select id from auth.users
on conflict (user_id) do nothing;
