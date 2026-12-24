-- =====================================================================
-- Bibeo Gym — Supabase PostgreSQL Schema + Row Level Security (RLS)
-- Hướng dẫn: Mở Supabase Dashboard -> SQL Editor -> dán toàn bộ và Run.
-- =====================================================================

create table if not exists public.user_profiles (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.exercises (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.routines (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.weekly_schedules (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.workouts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.body_metrics (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.nutrition_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.custom_foods (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.hydration_logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

create table if not exists public.weekly_quests (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  payload jsonb not null,
  primary key (id, user_id)
);

-- Enable Row Level Security (RLS) & strict owner-only policies
do $$
declare
  tbl text;
  tables text[] := array[
    'user_profiles',
    'exercises',
    'routines',
    'weekly_schedules',
    'workouts',
    'body_metrics',
    'nutrition_logs',
    'custom_foods',
    'hydration_logs',
    'weekly_quests'
  ];
begin
  foreach tbl in array tables loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "owner_all" on public.%I;', tbl);
    execute format(
      'create policy "owner_all" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl
    );
    execute format(
      'create index if not exists %I on public.%I (user_id, updated_at desc);',
      'idx_' || tbl || '_user_updated',
      tbl
    );
  end loop;
end $$;
