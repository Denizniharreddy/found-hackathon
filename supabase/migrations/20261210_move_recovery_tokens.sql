-- Migration: Move recovery_token out of public.reports into private public.report_recovery_tokens
-- Safe to run on an existing Supabase project that already ran the previous schema.sql.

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

-- Migrate any existing tokens out of public.reports if the column still exists
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'reports'
      and column_name = 'recovery_token'
  ) then
    insert into public.report_recovery_tokens (report_id, owner_id, recovery_token, is_active, created_at)
    select id, owner_id, recovery_token, true, created_at
    from public.reports
    where recovery_token is not null
    on conflict (report_id) do nothing;
  end if;
end $$;

drop index if exists public.idx_reports_recovery_token;
alter table public.reports drop column if exists recovery_token;

-- Lock down private tables against direct Data API access
alter table public.report_recovery_tokens enable row level security;
alter table public.report_secrets enable row level security;
alter table public.protected_items enable row level security;

revoke all on table public.report_recovery_tokens from public, anon, authenticated;
revoke all on table public.report_secrets from public, anon, authenticated;
revoke all on table public.protected_items from public, anon;

grant usage on schema public to anon, authenticated, service_role;
grant all on table public.protected_items to service_role;
grant all on table public.reports to service_role;
grant all on table public.report_recovery_tokens to service_role;
grant all on table public.report_secrets to service_role;
grant all on table public.conversations to service_role;
grant all on table public.messages to service_role;

grant select, insert, update, delete on table public.protected_items to authenticated;
grant select, insert, update on table public.conversations to authenticated;
grant select, insert on table public.messages to authenticated;
grant select on table public.reports to anon, authenticated;
