-- ============================================================================
-- AYATI — Future Supabase PostgreSQL Schema & Strict Row Level Security (RLS)
-- Architecture Blueprint (Inactive in Phase 1 — Ready for Phase 3+)
-- Every user-owned table enforces strict isolation: auth.uid() = user_id.
-- Religious reading activity and private reflections are treated as sensitive.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'ar', 'fr')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. User Preferences
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  arabic_font_scale text not null default 'lg' check (arabic_font_scale in ('sm', 'md', 'lg', 'xl')),
  show_translation boolean not null default true,
  focus_mode boolean not null default false,
  daily_ayah_goal integer not null default 5 check (daily_ayah_goal between 1 and 200),
  onboarding_completed boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "preferences_all_own"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Reading Progress (Sensitive Religious Activity)
create table if not exists public.reading_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_surah_number integer not null default 1 check (last_surah_number between 1 and 114),
  last_ayah_number integer not null default 1 check (last_ayah_number >= 1),
  daily_history_json jsonb not null default '{}'::jsonb,
  visited_ayah_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.reading_progress enable row level security;

create policy "reading_progress_all_own"
  on public.reading_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Bookmarks & Collections
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ayah_id text not null,
  surah_number integer not null check (surah_number between 1 and 114),
  ayah_number integer not null check (ayah_number >= 1),
  collection text not null default 'favorites' check (collection in ('favorites', 'study', 'memorize')),
  created_at timestamptz not null default now(),
  unique (user_id, ayah_id)
);

alter table public.bookmarks enable row level security;

create policy "bookmarks_all_own"
  on public.bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Private Reflections (Strictly Private Personal Journal)
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ayah_id text not null,
  surah_number integer not null check (surah_number between 1 and 114),
  ayah_number integer not null check (ayah_number >= 1),
  body text not null check (char_length(body) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reflections enable row level security;

create policy "reflections_all_own"
  on public.reflections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Reading Plan Enrollments
create table if not exists public.reading_plan_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null,
  completed_sessions integer not null default 0 check (completed_sessions >= 0),
  started_at timestamptz not null default now(),
  last_session_at timestamptz not null default now(),
  unique (user_id, plan_id)
);

alter table public.reading_plan_enrollments enable row level security;

create policy "plan_enrollments_all_own"
  on public.reading_plan_enrollments for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Provider-Independent Subscriptions (Read-only for users; writes via server-side webhook service role)
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tier text not null default 'free' check (tier in ('free', 'plus')),
  provider text not null default 'none' check (provider in ('none', 'stripe', 'apple', 'google')),
  provider_customer_id text,
  status text not null default 'inactive' check (status in ('inactive', 'active', 'canceled', 'past_due')),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "subscriptions_select_own"
  on public.subscriptions for select
  using (auth.uid() = user_id);
