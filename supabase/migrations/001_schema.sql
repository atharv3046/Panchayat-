-- =====================================================================
-- Panchayat Housing Society App — Phase 2: Database Schema
-- Run this FIRST in Supabase Dashboard -> SQL Editor -> New query.
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1. Custom enum types so only valid values are allowed
do $$ begin
  create type public.user_role as enum ('resident', 'admin', 'security', 'staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.approval_status as enum ('none', 'pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum ('open', 'assigned', 'in_progress', 'resolved');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.visitor_status as enum ('expected', 'entered', 'exited', 'waiting_approval', 'denied');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.transaction_type as enum ('income', 'expense');
exception when duplicate_object then null; end $$;

-- 2. App settings (keeps AI model name in one setting on the server)
create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values
  ('ai_model', 'claude-sonnet-5-6'),
  ('stt_model', 'whisper-large-v3-turbo')
on conflict (key) do nothing;

-- 3. Societies
create table if not exists public.societies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  city text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

-- 4. User profiles (one row per auth.users account)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  society_id uuid references public.societies(id) on delete set null,
  flat_number text,
  role public.user_role not null default 'resident',
  approval_status public.approval_status not null default 'none',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'mr', 'gu')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Tickets (Complaints & Job Cards)
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  society_id uuid not null references public.societies(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  flat_number text not null,
  title text not null,
  description text not null,
  category text not null,
  priority public.ticket_priority not null default 'medium',
  status public.ticket_status not null default 'open',
  is_private boolean not null default false,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_comments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  society_id uuid not null references public.societies(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.ticket_history (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  society_id uuid not null references public.societies(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  status public.ticket_status not null,
  note text,
  created_at timestamptz not null default now()
);

-- 6. Bye-laws (used by Bye-laws viewer and Rule Bot)
create table if not exists public.bye_laws (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  clause_number text not null,
  title text not null,
  content text not null,
  updated_at timestamptz not null default now()
);

-- 7. Polls (one vote per flat enforced by unique constraint)
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  title text not null,
  description text not null default '',
  options jsonb not null default '[]'::jsonb,
  closes_at timestamptz not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  society_id uuid not null references public.societies(id) on delete cascade,
  flat_number text not null,
  voted_by uuid not null references public.profiles(id) on delete cascade,
  option_index integer not null,
  created_at timestamptz not null default now(),
  unique (poll_id, flat_number)
);

-- 8. Accounts / Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  type public.transaction_type not null,
  category text not null,
  description text not null,
  amount numeric(12, 2) not null check (amount > 0),
  occurred_on date not null,
  created_at timestamptz not null default now()
);

-- 9. Service Providers
create table if not exists public.service_providers (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  category text not null,
  phone text not null,
  price_label text not null,
  rating numeric(2, 1) not null default 4.5,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

-- 10. Visitors & Gate passes
create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  flat_number text not null,
  visitor_name text not null,
  phone text,
  purpose text not null default 'Guest',
  pass_code text not null,
  qr_token text not null unique,
  status public.visitor_status not null default 'expected',
  expected_at timestamptz not null default now(),
  entered_at timestamptz,
  exited_at timestamptz,
  checked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 11. In-app Society Feed (used by Drama Filter — never reads WhatsApp)
create table if not exists public.society_messages (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  body text not null,
  is_announcement boolean not null default false,
  created_at timestamptz not null default now()
);

-- 12. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Helpful indexes for fast filtering
create index if not exists idx_profiles_society on public.profiles(society_id);
create index if not exists idx_tickets_society on public.tickets(society_id);
create index if not exists idx_tickets_created_by on public.tickets(created_by);
create index if not exists idx_tickets_assigned_to on public.tickets(assigned_to);
create index if not exists idx_visitors_society on public.visitors(society_id);
create index if not exists idx_visitors_pass_code on public.visitors(pass_code);
create index if not exists idx_notifications_user on public.notifications(user_id);
