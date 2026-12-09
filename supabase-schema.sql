-- GRYND Supabase Schema & Row Level Security (RLS)
-- Run this in your Supabase SQL Editor before deploying to Vercel.

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  completed_ids text[] not null default '{}',
  revision_ids text[] not null default '{}',
  skipped_dates text[] not null default '{}',
  daily_load integer not null default 3 check (daily_load in (2, 3, 4)),
  start_date date not null default current_date,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;
