# حِرفتي — دليل الانطلاق 🚀

## 1) قاعدة البيانات على Supabase
1. أنشئ مشروع Supabase ثم انسخ connection string (Session pooler أو Direct).
2. ضعها في البيئة:
   - `SUPABASE_DB_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`
   - أو `DATABASE_URL` بنفس القيمة (الاتصال يفعّل SSL تلقائياً لأي مضيف Supabase).
3. طبّق المخطط: `npx drizzle-kit push`
4. (اختياري للوسائط) فعّل التخزين:
   - `SUPABASE_URL=https://<ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY=<service role key>`
   - عندها `/api/upload` يرفع صور الطلبات ومعرض الأعمال إلى bucket باسم `hirfa-media` (يُنشأ تلقائياً) ويعيد روابط عامة؛ بدونها تعمل الصور مضغوطة inline.

## 2) متغيرات البيئة للإطلاق
- `NEXT_PUBLIC_SITE_URL=https://your-domain.com` (يُستخدم في sitemap/robots/OG/JSON-LD).
- `GOOGLE_SITE_VERIFICATION=<content of meta tag>` أو أضفه من لوحة الإدارة › إعدادات الموقع › كود تحقق Search Console.
- `HTTPS_ONLY=1` خلف HTTPS لجعل كوكيز الجلسة Secure.

## 3) فهرسة جوجل (Search Console)
- `robots.txt` و`sitemap.xml` مولّدان تلقائياً (`src/app/robots.ts`, `src/app/sitemap.ts`).
- وسم التحقق يُحقن تلقائياً في كل الصفحات عند ضبط الكود أعلاه.
- في Search Console: أضف الملكية › طريقة وسم HTML › انسخ المحتوى › الصقه في الإعدادات › ثم اطلب الفهرسة وأرسل `sitemap.xml`.
- بيانات منظمة JSON-LD: Organization + WebSite (SearchAction) + LocalBusiness لكل حرفي + FAQPage للمساعدة.

## 4) التطبيق القابل للتثبيت (PWA)
- `public/manifest.webmanifest` + أيقونات PNG (192/512/maskable/apple).
- Service worker (`public/sw.js`) يخزّن الهيكل والأصول للعمل offline، ولا يخزّن أبداً الصفحات الشخصية (dashboard/account/api).
- زر «ثبّت التطبيق» يظهر تلقائياً عندما يدعم المتصفح التثبيت.

## 5) الهوية PNG
- كل أصول الهوية مولّدة كـ PNG حقيقية: `node scripts/generate-brand.mjs`
  (اللوجو + كلمة حرفتي في صورة واحدة، أيقونات التطبيق، OG image).

## 6) الخصوصية والموقع
- موافقة الزائر اختيارية ومرة واحدة، بدون تتبع خلفي.
- إحداثيات الحرفي الدقيقة لا تغادر الخادم؛ للعامة شبكة تقريبية ~1 كم، ويمكن للحرفي إخفاء ظهوره كلياً.

## 7) التحقق قبل الإطلاق
```
npx next typegen
npm exec tsc -- --noEmit
npm run build
```

## 8) ملف قاعدة البيانات الجاهز للتشغيل (Supabase)
- `supabase/schema.sql` — شغّله الأول في Supabase SQL Editor (يبني كل الجداول + bucket التخزين `hirfa-media` وسياسة القراءة العامة).
- لا يوجد seed تجريبي: الباقات والحِرف والمحافظات تُنشأ تلقائيًا عند أول تشغيل، والمالك من `BOOTSTRAP_OWNER_EMAIL` / `BOOTSTRAP_OWNER_PASSWORD`. لقاعدة قائمة شغّل `supabase/activation-reviews-migration.sql`.
- كل شيء بعد كده يُدار من قاعدة البيانات/لوحة الإدارة (المالك، الباقات، الإعدادات…) — لا شيء hardcoded.

## 9) تنظيف صور المشاكل تلقائياً (توفير المساحة)
- كل صورة مشكلة لها `attachments_expire_at` = الآن + `attachmentTtlDays` (يتحكم فيه الأدمن من الإعدادات).
- تنظيف كسول مرة/ساعة داخل التطبيق + cron خارجي:
  - اضبط `CRON_SECRET` في البيئة.
  - Supabase pg_cron + pg_net مثال (كل ساعة):
    ```sql
    select cron.schedule('hirfa-cleanup','0 * * * *',
      $$select net.http_get(url => 'https://YOUR_DOMAIN/api/cron/cleanup?secret=YOUR_CRON_SECRET')$$);
    ```
  - أو أي cron خارجي يضرب `GET /api/cron/cleanup?secret=...`.
- الـ cron يمسح المراجع المنتهية من DB ويحذف الملفات المنتهية من Supabase Storage.
- الصور تُضغط خادمياً (1600px / JPEG 0.82) قبل التخزين، وعند تفعيل Supabase Storage يُخزَّن رابط قصير فقط في DB.

## 10) رابط المطور في الفوتر
- الفوتر يعرض: Developed By **EL-Sayed Hasan** (بلون مميز).
- ضع رابط موقعك من: لوحة الإدارة › إعدادات الموقع › «رابط المطور (EL-Sayed Hasan) في الفوتر».
- أو عبر البيئة: `NEXT_PUBLIC_DEVELOPER_URL=https://your-portfolio.com`.
- عند الضغط على الاسم يفتح الرابط في تبويب جديد.

## 11) Open Graph مميز لكل حرفي
- صورة OG ديناميكية PNG لكل بروفايل: `/api/og/<slug>` (صورته + اسمه + تخصصه + تقييمه + شارة الباقة + لوجو الموقع).
- مضبوطة تلقائياً في openGraph/twitter لكل صفحة حرفي، وOG عام للموقع `/brand/og-image.png`.

## 12) الحماية وحدود المعدّل
- Rate limits على: الدخول، الطلبات، العروض، القبول/الحجز، التوثيق، المعرض (صور/فيديو)، الخدمات، الموقع، الإجازات، إعادة الطلب، الرفع، البلاغات، التقييمات.
- حدود الباقات: عدد الصور/الفيديوهات/الخدمات enforced خادمياً.
- روابط الفيديو: YouTube فقط (https). وسائط آمنة فقط.
- ترويسات أمان: CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy.
- JSON-LD مُهرَّب ضد XSS، وتنقية النصوص من محارف التحكم.
