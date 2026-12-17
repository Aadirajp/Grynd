-- GRYND Supabase Schema & Row Level Security (RLS)
-- Run this in your Supabase SQL Editor before deploying to Vercel.

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  completed_ids text[] not null default '{}',
  completed_dates jsonb not null default '{}'::jsonb,
  focus_logs jsonb not null default '{}'::jsonb,
  revision_ids text[] not null default '{}',
  skipped_dates text[] not null default '{}',
  daily_load integer not null default 3 check (daily_load in (2, 3, 4)),
  start_date date not null default current_date,
  updated_at timestamptz not null default now()
);

alter table public.user_progress
  add column if not exists completed_dates jsonb not null default '{}'::jsonb;

alter table public.user_progress
  add column if not exists focus_logs jsonb not null default '{}'::jsonb;

alter table public.user_progress enable row level security;

-- Drop existing policies if re-running idempotently
drop policy if exists "Users can read own progress" on public.user_progress;
drop policy if exists "Users can insert own progress" on public.user_progress;
drop policy if exists "Users can update own progress" on public.user_progress;
drop policy if exists "Users can delete own progress" on public.user_progress;

create policy "Users can read own progress"
  on public.user_progress
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own progress"
  on public.user_progress
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own progress"
  on public.user_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own progress"
  on public.user_progress
  for delete
  using (auth.uid() = user_id);

-- Automatically maintain updated_at on updates
create or replace function public.handle_user_progress_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_progress_updated_at on public.user_progress;
create trigger set_user_progress_updated_at
  before update on public.user_progress
  for each row
  execute function public.handle_user_progress_updated_at();

-- Enable Supabase Realtime replication for instant phone <-> laptop sync
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_progress'
  ) then
    alter publication supabase_realtime add table public.user_progress;
  end if;
end;
$$;
