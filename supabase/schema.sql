-- Run this SQL in your Supabase SQL Editor to enable Contact Form & Admin Portfolio persistence.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  email text not null check (char_length(trim(email)) > 3),
  subject text default 'Portfolio inquiry',
  message text not null check (char_length(trim(message)) > 0),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

drop policy if exists "Allow public contact message insert" on public.contact_messages;
create policy "Allow public contact message insert"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (true);

create table if not exists public.portfolio_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_state enable row level security;

drop policy if exists "Public read portfolio state" on public.portfolio_state;
create policy "Public read portfolio state"
  on public.portfolio_state
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated admin write portfolio state" on public.portfolio_state;
create policy "Authenticated admin write portfolio state"
  on public.portfolio_state
  for all
  to authenticated
  using (true)
  with check (true);
