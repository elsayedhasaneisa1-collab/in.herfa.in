-- ===========================================================
-- حِرفتي — Supabase Row Level Security hardening
-- Run AFTER schema.sql on Supabase. The application talks to
-- Postgres with the service/owner role from the backend, so RLS
-- here protects the public anon/authenticated keys (PostgREST).
-- ===========================================================

-- 1) Enable RLS on every private table.
do $$
declare t text;
begin
  foreach t in array array[
    'users','sessions','staff','subscriptions','leads','service_requests',
    'quotes','verification_requests','reports','notifications','favorites',
    'login_attempts','password_resets','payments','payment_methods',
    'security_events','audit_logs','card_designs','site_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('alter table public.%I force row level security;', t);
  end loop;
end $$;

-- 2) Public catalogue stays readable (no personal data).
alter table public.plans enable row level security;
alter table public.specialties enable row level security;
alter table public.locations enable row level security;
alter table public.ads enable row level security;
alter table public.craftsmen enable row level security;
alter table public.services enable row level security;
alter table public.gallery enable row level security;
alter table public.reviews enable row level security;

create policy "public read plans" on public.plans for select using (active);
create policy "public read specialties" on public.specialties for select using (active);
create policy "public read locations" on public.locations for select using (active);
create policy "public read ads" on public.ads for select using (active);
create policy "public read craftsmen" on public.craftsmen for select using (status = 'active');
create policy "public read services" on public.services for select using (true);
create policy "public read gallery" on public.gallery for select using (true);
create policy "public read published reviews" on public.reviews for select using (status = 'published');

-- 3) Owner-scoped rows: a user may only read their own records.
--    (The backend bypasses RLS with the service role; these policies stop
--    direct PostgREST access with a stolen anon/authenticated JWT.)
create policy "own user row" on public.users for select
  using (auth.uid()::text = id::text);

create policy "own payments" on public.payments for select
  using (auth.uid()::text = user_id::text);

create policy "own notifications" on public.notifications for select
  using (auth.uid()::text = user_id::text);

create policy "own favorites" on public.favorites for select
  using (auth.uid()::text = user_id::text);

create policy "own requests" on public.service_requests for select
  using (auth.uid()::text = customer_user_id::text);

create policy "own leads" on public.leads for select
  using (exists (
    select 1 from public.craftsmen c
    where c.id = leads.craftsman_id and auth.uid()::text = c.user_id::text
  ));

-- 4) Financial + security tables: never writable from the client.
revoke insert, update, delete on public.payments from anon, authenticated;
revoke insert, update, delete on public.payment_methods from anon, authenticated;
revoke select on public.payment_methods from anon;
revoke all on public.security_events, public.audit_logs, public.login_attempts,
  public.password_resets, public.sessions, public.staff from anon, authenticated;

-- 5) Storage: public media readable, private receipts locked to the backend.
insert into storage.buckets (id, name, public) values ('hirfa-media','hirfa-media', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('hirfa-private','hirfa-private', false)
  on conflict (id) do nothing;

create policy "public media read" on storage.objects for select
  using (bucket_id = 'hirfa-media');
create policy "no direct private reads" on storage.objects for select
  using (bucket_id = 'hirfa-private' and false);

-- Owner-generated, single-use invite digests are only accessed by the server.
alter table if exists public.team_invites enable row level security;
do $$ begin
  if to_regclass('public.team_invites') is not null then
    revoke all on table public.team_invites from anon, authenticated;
  end if;
end $$;
