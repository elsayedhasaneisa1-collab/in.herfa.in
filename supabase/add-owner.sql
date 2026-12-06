-- ============================================================================
-- حِرفتي | إضافة مالك إضافي (أكثر من مالك للمنصة) — من Supabase فقط
-- ----------------------------------------------------------------------------
-- • إضافة مالك لا تتم من الموقع ولا من لوحة التحكم إطلاقاً؛ فقط من هنا (Supabase › SQL Editor).
-- • عدّل آخر سطر: البريد، والاسم، وكلمة المرور (10 أحرف على الأقل) أو اتركها NULL
--   لتتولد كلمة مرور قوية عشوائياً تظهر في نتيجة آخر SELECT (احفظها في مدير كلمات مرور).
-- • الوسيط الأخير promote_existing:
--     false (الافتراضي) ← ينشئ حساب مالك جديد فقط، ويرفض لو البريد مسجّل.
--     true             ← يرقّي حساباً موجوداً بنفس البريد إلى مالك (ويسجّل خروجه من كل الأجهزة).
-- • لا يوجد حد أقصى لعدد المالكين. كل المالكين لهم نفس الصلاحيات الكاملة.
-- • هذا حساب داخل public.users، وليس دور PostgreSQL أو مستخدم Supabase Auth.
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Session-local helper, never exposed as a public PostgREST RPC. No SECURITY DEFINER.
CREATE OR REPLACE FUNCTION pg_temp.hirfati_add_owner(
  input_email text,
  input_name text DEFAULT 'مالك المنصة',
  input_password text DEFAULT NULL,
  promote_existing boolean DEFAULT false
)
RETURNS TABLE (login_email text, initial_password text, result text, total_owners integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp
AS $owner$
DECLARE
  address text := lower(btrim(input_email));
  display_name text := left(coalesce(nullif(btrim(input_name), ''), 'مالك المنصة'), 80);
  crypto_schema text;
  secret text;
  digest text;
  existing_id integer;
  existing_role text;
BEGIN
  IF address IS NULL OR length(address) > 254 OR address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR address = 'new-owner@example.com' THEN
    RAISE EXCEPTION 'حدّد بريد المالك الجديد الحقيقي في آخر سطر قبل التشغيل.';
  END IF;
  -- Same lock as create-owner.sql / server bootstrap: concurrent runs are serialized.
  PERFORM pg_advisory_xact_lock(20260210);

  SELECT id, role INTO existing_id, existing_role FROM public.users WHERE lower(email) = address;

  IF existing_id IS NOT NULL AND existing_role = 'owner' THEN
    RAISE EXCEPTION 'هذا البريد مالك بالفعل. لم يتم تعديل أي شيء.';
  END IF;
  IF existing_id IS NOT NULL AND NOT promote_existing THEN
    RAISE EXCEPTION 'البريد مسجّل بالفعل كحساب (%). لترقيته إلى مالك اجعل الوسيط الأخير true.', existing_role;
  END IF;

  SELECT n.nspname INTO STRICT crypto_schema FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pgcrypto';

  IF input_password IS NOT NULL THEN
    IF length(input_password) < 10 THEN
      RAISE EXCEPTION 'كلمة المرور لازم تكون 10 أحرف على الأقل.';
    END IF;
    secret := input_password;
  ELSIF existing_id IS NULL THEN
    EXECUTE format('SELECT encode(%I.gen_random_bytes(24), ''hex'')', crypto_schema) INTO secret;
    secret := 'H9-' || secret;
  END IF;
  IF secret IS NOT NULL THEN
    EXECUTE format('SELECT %I.crypt($1, %I.gen_salt(''bf'', 12))', crypto_schema, crypto_schema) INTO digest USING secret;
  END IF;

  IF existing_id IS NULL THEN
    INSERT INTO public.users(name, email, password_hash, role, status)
    VALUES (display_name, address, digest, 'owner', 'active');
    RETURN QUERY SELECT address, secret, 'تم إنشاء مالك جديد — سجّل الدخول من /login'::text,
      (SELECT count(*)::int FROM public.users WHERE role = 'owner');
  ELSE
    UPDATE public.users
       SET role = 'owner',
           status = 'active',
           password_hash = coalesce(digest, password_hash)
     WHERE id = existing_id;
    -- An owner is never a workspace team member; drop memberships and force a fresh login.
    DELETE FROM public.staff WHERE user_id = existing_id;
    DELETE FROM public.sessions WHERE user_id = existing_id;
    RETURN QUERY SELECT address, coalesce(secret, '(لم تتغير كلمة المرور)'),
      format('تمت ترقية الحساب (%s) إلى مالك', existing_role),
      (SELECT count(*)::int FROM public.users WHERE role = 'owner');
  END IF;
END;
$owner$;

-- عدّل: البريد، الاسم، كلمة المرور (أو NULL)، وترقية حساب موجود (true/false)
SELECT * FROM pg_temp.hirfati_add_owner('NEW-OWNER@example.com', 'مالك المنصة', NULL, false);

-- لعرض كل المالكين الحاليين:
-- SELECT id, name, email, status, created_at FROM public.users WHERE role = 'owner' ORDER BY id;
