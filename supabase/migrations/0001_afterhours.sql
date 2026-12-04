-- Optional Supabase Postgres migration for standalone Vercel Postgres deployments.
-- Required server-side environment variables if migrating from Firestore:
--   SUPABASE_URL
--   SUPABASE_SERVICE_ROLE_KEY
--   SESSION_SECRET

create table if not exists public.players (
  id text primary key,
  username text not null unique,
  username_lower text not null unique,
  password_hash text not null,
  chips integer not null default 1000 check (chips >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.tables (
  id text primary key,
  name text not null,
  game_type text not null check (game_type in ('blackjack', 'roulette', 'dice_duel', 'hi_lo')),
  capacity integer not null check (capacity between 2 and 8),
  min_stake integer not null check (min_stake in (10, 25, 50)),
  is_seeded boolean not null default false,
  created_by_username text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.table_seats (
  table_id text not null references public.tables(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  username text not null,
  joined_at timestamptz not null default now(),
  last_heartbeat_at timestamptz not null default now(),
  primary key (table_id, player_id)
);

create table if not exists public.active_rounds (
  player_id text primary key references public.players(id) on delete cascade,
  round_id text not null,
  table_id text not null references public.tables(id) on delete cascade,
  game_type text not null check (game_type in ('blackjack', 'hi_lo')),
  stake integer not null check (stake > 0),
  server_state jsonb not null,
  updated_at timestamptz not null default now()
);
