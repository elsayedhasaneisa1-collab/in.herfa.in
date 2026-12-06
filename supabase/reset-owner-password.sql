-- حِرفتي | إعادة تعيين كلمة مرور المالك (لو نسيتها).
-- عدّل البريد وكلمة المرور الجديدة (10 أحرف على الأقل) في آخر سطر، ثم شغّل الملف كاملاً في Supabase › SQL Editor.
-- يغيّر كلمة مرور حساب المالك فقط، ويسجّل خروجه من كل الأجهزة. لا يرقّي أي حساب آخر.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION pg_temp.hirfati_reset_owner_password(input_email text, new_password text)
RETURNS TABLE (login_email text, status text)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp
AS $reset$
DECLARE
  address text := lower(btrim(input_email));
  crypto_schema text;
  digest text;
  owner_id integer;
BEGIN
  IF new_password IS NULL OR length(new_password) < 10 THEN
    RAISE EXCEPTION 'كلمة المرور لازم تكون 10 أحرف على الأقل.';
  END IF;
  SELECT id INTO owner_id FROM public.users WHERE lower(email) = address AND role = 'owner';
  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'مفيش مالك بالبريد ده. تأكد من البريد، أو أنشئ المالك بملف create-owner.sql.';
  END IF;
  SELECT n.nspname INTO STRICT crypto_schema FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pgcrypto';
  EXECUTE format('SELECT %I.crypt($1, %I.gen_salt(''bf'', 12))', crypto_schema, crypto_schema) INTO digest USING new_password;
  UPDATE public.users SET password_hash = digest, status = 'active' WHERE id = owner_id;
  DELETE FROM public.sessions WHERE user_id = owner_id;
  DELETE FROM public.login_attempts WHERE lower(email) = address;
  RETURN QUERY SELECT address, 'تم تغيير كلمة المرور — سجّل دخولك من /login'::text;
END;
$reset$;

-- غيّر البريد وكلمة المرور الجديدة:
SELECT * FROM pg_temp.hirfati_reset_owner_password('YOUR-EMAIL@example.com', 'NewStrongPass2026');
