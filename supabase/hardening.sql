-- ============================================================================
-- حِرفتي | تحصين Supabase (hardening) — آمن لإعادة التشغيل في أي وقت
-- شغّله في Supabase › SQL Editor بعد full-setup.sql.
--
-- المبدأ: التطبيق بيتصل بقاعدة البيانات من الخادم فقط (Next.js server components /
-- route actions) عبر Transaction pooler. مفاتيح `anon` و`authenticated` الخاصة بـ
-- PostgREST/Supabase JS **لازم ما توصلش لأي جدول أو دالة** — حتى لو اتسربت في
-- متصفح أو مستودع.
--
-- الملف ده بيعمل:
--   1) RLS على كل جداول public (الحالية والمستقبلية) بدون سياسات = رفض افتراضي
--   2) سحب كل الصلاحيات على الجداول والمتسلسلات من PUBLIC/anon/authenticated
--   3) سحب USAGE على schema public ومنع إنشاء كائنات فيه من الأدوار العامة
--   4) سحب EXECUTE على كل الدوال + Default Privileges للجداول/الدوال الجديدة
--   5) مهلات زمنية وحدود اتصال للأدوار العامة (حماية من الاستنزاف)
--   6) استعلامات تحقق في الآخر
-- ============================================================================
BEGIN;
SET LOCAL statement_timeout = 0;
SET LOCAL lock_timeout = '20s';
SET LOCAL search_path = pg_catalog, pg_temp;

-- 1) Row Level Security on EVERY current table in public (deny-by-default: no policies)
DO $rls$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
  LOOP
    -- ENABLE (not FORCE): the app connects as the table owner (postgres) and must
    -- keep working, while anon/authenticated are denied because no policies exist.
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.relname);
  END LOOP;
END $rls$;

-- 2) + 3) Revoke everything from the public/PostgREST roles (tables, sequences, schema)
DO $revoke$
DECLARE
  t record;
  seq record;
  client_role text;
BEGIN
  FOREACH client_role IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = client_role) THEN
      CONTINUE;
    END IF;

    FOR t IN
      SELECT c.relname
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m')
    LOOP
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', t.relname, client_role);
    END LOOP;

    FOR seq IN
      SELECT c.relname
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'S'
    LOOP
      EXECUTE format('REVOKE ALL ON SEQUENCE public.%I FROM %I', seq.relname, client_role);
    END LOOP;

    EXECUTE format('REVOKE ALL ON SCHEMA public FROM %I', client_role);
    EXECUTE format('REVOKE CREATE ON SCHEMA public FROM %I', client_role);
  END LOOP;

  REVOKE ALL ON SCHEMA public FROM PUBLIC;
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
END $revoke$;

-- 4) No EXECUTE on any function/procedure for the public roles (+ future objects)
DO $funcs$
DECLARE
  r record;
  client_role text;
BEGIN
  FOREACH client_role IN ARRAY ARRAY['anon','authenticated','PUBLIC'] LOOP
    IF client_role <> 'PUBLIC' AND NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = client_role) THEN
      CONTINUE;
    END IF;
    FOR r IN
      SELECT p.oid::regprocedure AS signature
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
    LOOP
      BEGIN
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM %I', r.signature, client_role);
      EXCEPTION WHEN others THEN NULL;
      END;
    END LOOP;
  END LOOP;
END $funcs$;

-- Anything created later stays locked by default.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON ROUTINES FROM PUBLIC, anon, authenticated;

-- 5) Resource safety for the public roles (the app role keeps its own pool limits
--    from src/db/index.ts: small pool + statement/query timeouts + bounded queue).
DO $limits$
DECLARE client_role text;
BEGIN
  FOREACH client_role IN ARRAY ARRAY['anon','authenticated','authenticator'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = client_role) THEN
      CONTINUE;
    END IF;
    EXECUTE format('ALTER ROLE %I SET statement_timeout = ''5s''', client_role);
    EXECUTE format('ALTER ROLE %I SET lock_timeout = ''5s''', client_role);
    EXECUTE format('ALTER ROLE %I SET idle_in_transaction_session_timeout = ''10s''', client_role);
    -- blocks search_path hijacking through a role-level temp schema
    EXECUTE format('ALTER ROLE %I SET search_path = pg_catalog, pg_temp', client_role);
    IF client_role <> 'authenticator' THEN
      EXECUTE format('ALTER ROLE %I CONNECTION LIMIT 25', client_role);
    END IF;
  END LOOP;
END $limits$;

COMMIT;

-- ============================================================================
-- 6) التحقق — كل نتيجة لازم تكون 0 (أو كما هو موضح)
-- ============================================================================
-- (أ) جداول بلا RLS:
SELECT count(*) AS tables_without_rls
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity;

-- (ب) صلاحيات متبقية للأدوار العامة على الجداول:
SELECT count(*) AS leftover_table_grants
FROM information_schema.role_table_grants g
WHERE g.grantee IN ('anon','authenticated','PUBLIC')
  AND g.table_schema = 'public';

-- (ج) صلاحيات متبقية على المتسلسلات:
SELECT count(*) AS leftover_sequence_grants
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_catalog.pg_roles r ON r.rolname IN ('anon','authenticated')
WHERE n.nspname = 'public' AND c.relkind = 'S'
  AND has_sequence_privilege(r.rolname, c.oid, 'USAGE');

-- (د) USAGE على schema public:
SELECT count(*) AS schema_usage_grants
FROM pg_namespace n
JOIN pg_catalog.pg_roles r ON r.rolname IN ('anon','authenticated')
WHERE n.nspname = 'public' AND has_schema_privilege(r.rolname, n.oid, 'USAGE');

-- (هـ) مهلات الأدوار العامة:
SELECT rolname, rolconfig FROM pg_roles
WHERE rolname IN ('anon','authenticated','authenticator') ORDER BY rolname;

-- ============================================================================
-- اختياري: تنظيف دوري داخل Supabase (pg_cron + pg_net) للحفاظ على موارد القاعدة
-- ============================================================================
-- select cron.schedule('hirfati-cleanup', '17 * * * *',
--   $cron$ select net.http_get(url := 'https://herfatyspace.vercel.app/api/cron/cleanup?secret=' || current_setting('app.settings.cron_secret', true)) $cron$);
-- (أو أي cron خارجي بينادي نفس الرابط بـ CRON_SECRET.)
-- التنظيف بيشمل: الجلسات المنتهية، رموز الاسترجاع، سجلات الدخول (آخر 100 فقط)،
-- اشتراكات Push الميتة/اليتيمة، والإشعارات المقروءة الأقدم من مدة الاحتفاظ.
