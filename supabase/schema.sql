-- Found: Complete Supabase Database Schema & Row Level Security (RLS)
-- Run this entire script in your Supabase Dashboard -> SQL Editor -> New query.

create extension if not exists pgcrypto;

-- 1. Protected personal belongings (linked to NFC stickers and backup QR codes)
create table if not exists public.protected_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category text not null,
  safe_note text not null default '',
  approx_area text not null default '',
  recovery_token text unique not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_protected_items_owner
  on public.protected_items (owner_id, created_at desc);

create index if not exists idx_protected_items_token
  on public.protected_items (recovery_token)
  where is_active = true;

-- 2. Public lost & found reports (no private answers or recovery tokens stored here)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  type text not null check (type in ('lost', 'found')),
  title text not null,
  category text not null,
  description text not null,
  event_date date not null,
  zone_label text not null,
  approx_lat double precision not null,
  approx_lng double precision not null,
  question text not null default '',
  status text not null default 'open' check (status in ('open', 'recovered')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_created_at
  on public.reports (created_at desc);

-- 3. Private recovery tokens for found reports (completely isolated from anon Data API)
create table if not exists public.report_recovery_tokens (
  report_id uuid primary key references public.reports (id) on delete cascade,
  owner_id uuid references auth.users (id) on delete set null,
  recovery_token text unique not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_report_recovery_tokens_lookup
  on public.report_recovery_tokens (recovery_token)
  where is_active = true;

-- 4. Private verification answers & server-enforced 3-attempt limit
create table if not exists public.report_secrets (
  report_id uuid primary key references public.reports (id) on delete cascade,
  answer_hash text not null,
  attempts_used integer not null default 0 check (attempts_used >= 0),
  verified_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 5. Private conversations between item owner and finder
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  protected_item_id uuid references public.protected_items (id) on delete set null,
  report_id uuid references public.reports (id) on delete set null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  finder_id uuid not null references auth.users (id) on delete cascade,
  item_title text not null,
  handoff_area text not null default '',
  status text not null default 'open' check (status in ('open', 'handoff_arranged', 'recovered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_conversations_item_finder
  on public.conversations (protected_item_id, finder_id)
  where protected_item_id is not null;

create unique index if not exists idx_conversations_report_finder
  on public.conversations (report_id, finder_id)
  where report_id is not null;

create index if not exists idx_conversations_participants
  on public.conversations (owner_id, finder_id, updated_at desc);

-- 6. Private messages inside a conversation
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  sender_role text not null check (sender_role in ('owner', 'finder')),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation
  on public.messages (conversation_id, created_at asc);

-- Enable Row Level Security (RLS) on all tables
alter table public.protected_items enable row level security;
alter table public.reports enable row level security;
alter table public.report_recovery_tokens enable row level security;
alter table public.report_secrets enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Revoke direct Data API access on private tables first, then grant exact roles
revoke all on table public.report_recovery_tokens from public, anon, authenticated;
revoke all on table public.report_secrets from public, anon, authenticated;
revoke all on table public.protected_items from public, anon;

-- Grant server-side service_role full access across all tables
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.protected_items to service_role;
grant all on table public.reports to service_role;
grant all on table public.report_recovery_tokens to service_role;
grant all on table public.report_secrets to service_role;
grant all on table public.conversations to service_role;
grant all on table public.messages to service_role;

-- Grant authenticated users permissions (enforced by RLS policies below)
grant select, insert, update, delete on table public.protected_items to authenticated;
grant select, insert, update on table public.conversations to authenticated;
grant select, insert on table public.messages to authenticated;

-- Protected items: authenticated owners only
drop policy if exists "Owners can manage own protected items" on public.protected_items;
create policy "Owners can manage own protected items"
  on public.protected_items
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Public reports: read-only public access to non-sensitive columns only
grant select on table public.reports to anon, authenticated;
drop policy if exists "Public can read public reports" on public.reports;
create policy "Public can read public reports"
  on public.reports
  for select
  to anon, authenticated
  using (true);

-- Intentionally NO policies or grants on public.report_recovery_tokens or
-- public.report_secrets; accessed strictly via Next.js server routes using service_role.

-- Conversations: ONLY owner or finder participant can read, create, or update
drop policy if exists "Participants can read conversations" on public.conversations;
create policy "Participants can read conversations"
  on public.conversations
  for select
  to authenticated
  using (auth.uid() = owner_id or auth.uid() = finder_id);

drop policy if exists "Finders can start conversations" on public.conversations;
create policy "Finders can start conversations"
  on public.conversations
  for insert
  to authenticated
  with check (auth.uid() = finder_id and auth.uid() <> owner_id);

drop policy if exists "Participants can update handoff status" on public.conversations;
create policy "Participants can update handoff status"
  on public.conversations
  for update
  to authenticated
  using (auth.uid() = owner_id or auth.uid() = finder_id)
  with check (auth.uid() = owner_id or auth.uid() = finder_id);

-- Messages: ONLY conversation participants can read and send messages
drop policy if exists "Participants can read messages" on public.messages;
create policy "Participants can read messages"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.owner_id = auth.uid() or c.finder_id = auth.uid())
    )
  );

drop policy if exists "Participants can send messages" on public.messages;
create policy "Participants can send messages"
  on public.messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.owner_id = auth.uid() or c.finder_id = auth.uid())
    )
  );
