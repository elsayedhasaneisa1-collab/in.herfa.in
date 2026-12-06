-- حِرفتي | حذف الحرفيين التجريبيين المعروفين من النسخة القديمة فقط.
-- خذ نسخة احتياطية من قاعدة الإنتاج أولاً. شغّل schema.sql قبل هذا الملف.
-- بيان واحد ذري، قابل للتكرار. لا يعتمد على أرقام الصفوف أو قطاع البريد أو كلمة مرور قديمة.
-- المطابقة تشمل: الرابط + الاسم + الهاتف + التخصص + المدينة + الحساب المرتبط (أو ملف يتيم).
-- عند وجود نشاط حقيقي مرتبط بالملف، يتم إخفاؤه بدلاً من حذف السجلات التجارية.
DO $cleanup$
DECLARE
  ids integer[]; accounts integer[]; retained integer[]; removed integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(20260210);
  WITH known(slug,name,phone,craft,city) AS (VALUES
      ('karim-abdelfattah', 'كريم عبد الفتاح', '01066778899', 'حدادة ولحام', 'طنطا'),
      ('noha-sadek', 'نهى صادق', '01011229988', 'تنظيف وصيانة', 'الجيزة'),
      ('islam-reggab', 'إسلام رجب', '01088990011', 'سباكة', 'الإسكندرية'),
      ('sayed-shalaby', 'سيد الشاذلي', '01122334455', 'دهان وديكور', 'المنصورة'),
      ('mahmoud-samean', 'محمود سمعان', '01033445566', 'تكييف وصيانة', 'القاهرة'),
      ('omar-ragab', 'عم رجب', '01099887766', 'نجارة', 'القاهرة'),
      ('wael-nabil', 'وائل نبيل', '01077889900', 'أجهزة منزلية', 'القاهرة'),
      ('ahmed-fathy', 'أحمد فتحي', '01099001122', 'كهرباء', 'الجيزة'),
      ('fatma-el-sayed', 'فاطمة السيد', '01055667788', 'خياطة وتفصيل', 'القاهرة'),
      ('amir-fathy', 'أمير فتحي', '01011223344', 'نجارة', 'القاهرة')
  ) SELECT coalesce(array_agg(c.id), '{}'::integer[]),
      (SELECT coalesce(array_agg(u2.id),'{}'::integer[]) FROM public.users u2 JOIN known k2 ON lower(u2.email)=k2.slug||'@hirfa.eg' AND u2.name=k2.name AND u2.phone=k2.phone WHERE u2.role='craftsman')
    INTO ids, accounts FROM public.craftsmen c
    JOIN known k ON (c.slug,c.name,c.phone,c.craft,c.city)=(k.slug,k.name,k.phone,k.craft,k.city)
    LEFT JOIN public.users u ON u.id=c.user_id
    WHERE c.user_id IS NULL OR (u.role='craftsman' AND lower(u.email)=k.slug||'@hirfa.eg');

  -- Preserve payment history and any post-launch customer interactions.
  SELECT coalesce(array_agg(c.id),'{}'::integer[]) INTO retained FROM public.craftsmen c
    WHERE c.id=ANY(ids) AND (
      EXISTS(SELECT 1 FROM public.payments p WHERE p.craftsman_id=c.id OR p.user_id=c.user_id)
      OR EXISTS(SELECT 1 FROM public.reviews r WHERE r.craftsman_id=c.id AND r.author_user_id IS NOT NULL)
      OR EXISTS(SELECT 1 FROM public.leads l WHERE l.craftsman_id=c.id)
      OR EXISTS(SELECT 1 FROM public.service_requests r WHERE r.assigned_craftsman_id=c.id AND r.tracking_code NOT IN ('HRF-1042','HRF-1088','HRF-2001'))
      OR EXISTS(SELECT 1 FROM public.quotes q JOIN public.service_requests r ON r.id=q.request_id WHERE q.craftsman_id=c.id AND r.tracking_code NOT IN ('HRF-1042','HRF-1088','HRF-2001'))
    );
  UPDATE public.craftsmen SET status='suspended',featured=false,verified=false WHERE id=ANY(retained) AND status<>'suspended';
  -- Restrict all other cleanup to the exact legacy fixture signatures.
  DELETE FROM public.service_requests WHERE (tracking_code,title) IN (
    ('HRF-2001','ترميم دولاب خشب وتغيير المفصلات'),('HRF-1042','تجديد مطبخ خشب وتركيب مفصلات سوفت كلوز'),('HRF-1088','صيانة وشحن تكييف سبليت 2.25 حصان')) AND customer_phone='01022334455';
  DELETE FROM public.reports WHERE craftsman_id=ANY(ids) AND reason='رقم تليفون لا يخص صاحب الحرفة' AND details='حاولت الاتصال مرتين والخط مغلق طول اليوم، يرجى المراجعة.';
  DELETE FROM public.craftsmen WHERE id=ANY(ids) AND NOT(id=ANY(retained));
  GET DIAGNOSTICS removed = ROW_COUNT;
  DELETE FROM public.users u WHERE u.id=ANY(accounts) AND u.role='craftsman'
    AND NOT EXISTS(SELECT 1 FROM public.craftsmen c WHERE c.user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.service_requests r WHERE r.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.leads l WHERE l.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.reviews r WHERE r.author_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.staff s WHERE s.user_id=u.id OR s.owner_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.payments p WHERE p.user_id=u.id);
  DELETE FROM public.users u WHERE u.role='customer' AND lower(u.email)='sara@hirfa.eg' AND u.name='سارة محمود' AND u.phone='01022334455'
    AND NOT EXISTS(SELECT 1 FROM public.service_requests r WHERE r.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.leads l WHERE l.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.reviews r WHERE r.author_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.payments p WHERE p.user_id=u.id);
  DELETE FROM public.staff WHERE user_id IS NULL AND (email,name) IN (('maha@hirfa.eg','مها عبد الله'),('karim@hirfa.eg','كريم سامي'),('noura@hirfa.eg','نورا حسن'));
  DELETE FROM public.ads WHERE (title,advertiser_name) IN (
    ('خصم 20% على عدد النجارة والكهرباء الأصلية','شركة النيل للعدد والمعدات'),
    ('دهانات أصلية وألوان كمبيوتر بأقل سعر متر','توكيل ألوان مصر للدهانات'),
    ('توريد خامات السباكة والكهرباء المعتمدة بالضمان','مؤسسة الأمل للتوريدات الهندسية'),
    ('خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل','معرض الدلتا للأخشاب'),
    ('مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل','شركة البناء الحديث للتوريدات'));
  -- Genuine accounts sometimes inherited a stock avatar. Clear the photo, never the account.
  UPDATE public.craftsmen SET avatar_url='' WHERE avatar_url ~ '^/images/avatars/craftsman-([1-9]|10)\.jpg$';
  UPDATE public.users SET avatar_url='' WHERE avatar_url ~ '^/images/avatars/craftsman-([1-9]|10)\.jpg$';
  RAISE NOTICE 'Hirfati: removed % legacy demo profiles; % archived to retain customer history.',removed,cardinality(retained);
END;
$cleanup$;
