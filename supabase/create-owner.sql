-- حِرفتي | إنشاء أول مالك حقيقي، بعد تنفيذ schema.sql.
-- عدّل البريد في آخر سطر، ويمكنك كتابة كلمة مرورك (10 أحرف على الأقل) بدل NULL،
-- أو اتركها NULL لتتولد كلمة مرور قوية عشوائياً وتظهر في نتيجة آخر SELECT. احفظها في مدير كلمات مرور.
-- ثم شغّل الملف كاملاً في Supabase › SQL Editor.
-- لا توجد كلمة سر ثابتة. إعادة التشغيل لا تغيّر مالكاً موجوداً ولا ترقّي عميلاً.
-- هذا حساب داخل public.users، وليس دور PostgreSQL أو مستخدم Supabase Auth.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Session-local helper, never exposed as a public PostgREST RPC. No SECURITY DEFINER.
CREATE OR REPLACE FUNCTION pg_temp.hirfati_create_first_owner(input_email text, input_password text DEFAULT NULL)
RETURNS TABLE (login_email text, initial_password text)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp
AS $owner$
DECLARE
  address text := lower(btrim(input_email));
  crypto_schema text;
  secret text;
  digest text;
BEGIN
  IF address IS NULL OR length(address) > 254 OR address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR address = 'your-email@example.com' THEN
    RAISE EXCEPTION 'حدّد بريدك الحقيقي في آخر سطر قبل التشغيل.';
  END IF;
  -- Shared with server-side bootstrap: simultaneous calls cannot create two owners.
  PERFORM pg_advisory_xact_lock(20260210);
  IF EXISTS (SELECT 1 FROM public.users WHERE role='owner') THEN
    RAISE EXCEPTION 'يوجد مالك بالفعل. لم يتم تعديل أي حساب أو كلمة مرور.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.users WHERE lower(email)=address) THEN
    RAISE EXCEPTION 'البريد مسجل بالفعل. استخدم بريداً جديداً للمالك؛ لا يتم رفع صلاحيات حساب موجود.';
  END IF;
  SELECT n.nspname INTO STRICT crypto_schema FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pgcrypto';
  -- Find pgcrypto in either public or extensions; do not depend on the session search_path.
  IF input_password IS NOT NULL THEN
    IF length(input_password) < 10 THEN
      RAISE EXCEPTION 'كلمة المرور لازم تكون 10 أحرف على الأقل.';
    END IF;
    secret := input_password;
  ELSE
    EXECUTE format('SELECT encode(%I.gen_random_bytes(24), ''hex'')',crypto_schema) INTO secret;
    secret := 'H9-' || secret;
  END IF;
  EXECUTE format('SELECT %I.crypt($1, %I.gen_salt(''bf'', 12))',crypto_schema,crypto_schema) INTO digest USING secret;
  INSERT INTO public.users(name,email,password_hash,role,status) VALUES ('مالك المنصة',address,digest,'owner','active');
  RETURN QUERY SELECT address,secret;
END;
$owner$;

-- غيّر البريد. اختياري: اكتب كلمة مرورك بين علامتي اقتباس بدل NULL، مثال: 'MyStrongPass2026'
SELECT * FROM pg_temp.hirfati_create_first_owner('YOUR-EMAIL@example.com', NULL);
