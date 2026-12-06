-- ===========================================================
-- حِرفتي — حذف كل البيانات التجريبية القديمة (الحرفيون العشرة، العميلة، الطلبات، العروض، الإعلانات).
-- الصقه في Supabase › SQL Editor ثم Run. آمن للتكرار ولا يمسّ أي حساب أو طلب حقيقي.
-- (التطبيق ينفّذ نفس الحذف تلقائيًا مرة واحدة عند أول تشغيل للنسخة الجديدة.)
-- ===========================================================

BEGIN;

-- الطلبات التجريبية (العروض المرتبطة بها تُحذف معها)
delete from public.service_requests
where tracking_code in ('HRF-1042', 'HRF-1088', 'HRF-2001');

-- الحرفيون التجريبيون (خدماتهم ومعارضهم وتقييماتهم وبطاقاتهم تُحذف معهم)
delete from public.craftsmen
where slug in (
  'amir-fathy', 'omar-ragab', 'sayed-shalaby', 'mahmoud-samean', 'fatma-el-sayed',
  'karim-abdelfattah', 'wael-nabil', 'islam-reggab', 'ahmed-fathy', 'noha-sadek'
);

-- حسابات الدخول التجريبية
delete from public.users
where email in (
  'sara@hirfa.eg',
  'amir-fathy@hirfa.eg', 'omar-ragab@hirfa.eg', 'sayed-shalaby@hirfa.eg', 'mahmoud-samean@hirfa.eg',
  'fatma-el-sayed@hirfa.eg', 'karim-abdelfattah@hirfa.eg', 'wael-nabil@hirfa.eg', 'islam-reggab@hirfa.eg',
  'ahmed-fathy@hirfa.eg', 'noha-sadek@hirfa.eg'
);

-- أعضاء الطاقم التجريبيون والبلاغ التجريبي
delete from public.staff where email in ('maha@hirfa.eg', 'karim@hirfa.eg', 'noura@hirfa.eg');
delete from public.reports where reporter_name = 'مستخدم زائر' and reporter_phone = '01100998877';

-- الإعلانات التجريبية
delete from public.ads
where title in (
  'خصم 20% على عدد النجارة والكهرباء الأصلية',
  'دهانات أصلية وألوان كمبيوتر بأقل سعر متر',
  'توريد خامات السباكة والكهرباء المعتمدة بالضمان',
  'خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل',
  'مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل'
);

-- الحساب الافتراضي admin@hirfa.eg (كلمة سره منشورة علنًا): يُحذف فقط إذا كان عندك مالك آخر،
-- حتى لا تفقد الدخول. أنشئ مالكك أولًا من add-owner.sql ثم أعد تشغيل هذا الملف.
delete from public.users
where email = 'admin@hirfa.eg'
  and exists (select 1 from public.users o where o.role = 'owner' and o.email <> 'admin@hirfa.eg');

insert into public.site_settings (key, value)
values ('system.legacy_demo_cleanup.v1', '{"completed": true}'::jsonb)
on conflict (key) do nothing;

COMMIT;

-- النتيجة بعد الحذف
select
  (select count(*) from public.craftsmen) as craftsmen,
  (select count(*) from public.users) as users,
  (select count(*) from public.users where role = 'owner') as owners,
  (select count(*) from public.reviews) as reviews,
  (select count(*) from public.service_requests) as service_requests,
  (select count(*) from public.ads) as ads;
