-- wisprcode waitlist schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL) or via the CLI.

create table if not exists public.waitlist (
  id         uuid        primary key default gen_random_uuid(),
  email      text        not null unique,
  created_at timestamptz not null default now()
);

-- RLS is required for any table in the public schema reachable via the Data API.
alter table public.waitlist enable row level security;

-- Public signups: anon + authenticated may INSERT only.
-- There is deliberately NO select/update/delete policy, so the email list
-- cannot be read or modified through the Data API with a publishable key.
-- View signups from the Supabase Dashboard (which uses the secret key).
drop policy if exists "waitlist_insert" on public.waitlist;
create policy "waitlist_insert"
  on public.waitlist
  for insert
  to anon, authenticated
  with check (true);

-- Reach the table through the Data API, insert-only.
grant insert on public.waitlist to anon, authenticated;
