-- Grant server (service_role) and authenticated user permissions on all Found tables
-- Run this in Supabase Dashboard -> SQL Editor -> New query if /api/reports returns 42501 permission denied.

grant usage on schema public to anon, authenticated, service_role;

revoke all on table public.report_recovery_tokens from public, anon, authenticated;
revoke all on table public.report_secrets from public, anon, authenticated;
revoke all on table public.protected_items from public, anon;

grant all on table public.protected_items to service_role;
grant all on table public.reports to service_role;
grant all on table public.report_recovery_tokens to service_role;
grant all on table public.report_secrets to service_role;
grant all on table public.conversations to service_role;
grant all on table public.messages to service_role;

grant select on table public.reports to anon, authenticated;
grant select, insert, update, delete on table public.protected_items to authenticated;
grant select, insert, update on table public.conversations to authenticated;
grant select, insert on table public.messages to authenticated;
