-- ============================================================================
-- حِرفتي | سحب صلاحية مالك (من Supabase فقط)
-- ----------------------------------------------------------------------------
-- • يحوّل المالك المحدد إلى عميل عادي (customer) ويسجّل خروجه من كل الأجهزة.
-- • يرفض التنفيذ لو هيتبقى صفر مالكين — لازم يفضل مالك واحد نشط على الأقل.
-- • عدّل البريد في آخر سطر ثم شغّل الملف كاملاً في Supabase › SQL Editor.
-- ============================================================================
CREATE OR REPLACE FUNCTION pg_temp.hirfati_remove_owner(input_email text)
RETURNS TABLE (removed_email text, remaining_owners integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp
AS $remove$
DECLARE
  address text := lower(btrim(input_email));
  target_id integer;
  others integer;
BEGIN
  PERFORM pg_advisory_xact_lock(20260210);
  SELECT id INTO target_id FROM public.users WHERE lower(email) = address AND role = 'owner';
  IF target_id IS NULL THEN
    RAISE EXCEPTION 'مفيش مالك بالبريد ده.';
  END IF;
  SELECT count(*)::int INTO others FROM public.users WHERE role = 'owner' AND status = 'active' AND id <> target_id;
  IF others < 1 THEN
    RAISE EXCEPTION 'لا يمكن سحب آخر مالك نشط. أضف مالكاً آخر أولاً بملف add-owner.sql.';
  END IF;
  UPDATE public.users SET role = 'customer' WHERE id = target_id;
  DELETE FROM public.sessions WHERE user_id = target_id;
  RETURN QUERY SELECT address, others;
END;
$remove$;

SELECT * FROM pg_temp.hirfati_remove_owner('OWNER-TO-REMOVE@example.com');
