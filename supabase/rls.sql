-- حِرفتي: optional reapplication of the server-only security policy included in schema.sql.
BEGIN;
SET LOCAL search_path TO pg_catalog, public;
-- The application uses server-side sessions, not Supabase Auth UUIDs.
-- Only the table owner / a trusted backend role should read these tables directly.
-- No client role is granted access to account hashes, invite digests, or private data.
DO $protect$
DECLARE t text; client_role text; seq text;
BEGIN
  FOREACH t IN ARRAY ARRAY['ads', 'app_secrets', 'audit_logs', 'card_designs', 'complaints', 'craftsman_requests', 'craftsmen', 'discount_codes', 'favorites', 'gallery', 'job_seekers', 'leads', 'locations', 'login_attempts', 'media_uploads', 'notifications', 'password_resets', 'payment_methods', 'payments', 'plans', 'product_comments', 'product_orders', 'product_reactions', 'product_saves', 'products', 'push_subscriptions', 'quotes', 'reports', 'reviews', 'security_events', 'service_requests', 'services', 'sessions', 'site_settings', 'specialties', 'staff', 'subscriptions', 'team_invites', 'users', 'verification_requests'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', t);
    seq := NULL;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=t AND column_name='id') THEN
      seq := pg_get_serial_sequence(format('public.%I', t), 'id');
    END IF;
    IF seq IS NOT NULL THEN EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM PUBLIC', seq); END IF;
    FOREACH client_role IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=client_role) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I',t,client_role);
        IF seq IS NOT NULL THEN EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM %I',seq,client_role); END IF;
      END IF;
    END LOOP;
  END LOOP;
END $protect$;
COMMIT;
