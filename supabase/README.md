# SQL حِرفتي — خطوات التشغيل

## 1) إنشاء/ترقية قاعدة البيانات
شغّل **[full-setup.sql](full-setup.sql)** كاملاً في Supabase › SQL Editor.
ينشئ الجداول الـ٣١ (منها media_uploads لروابط الصور، وpush_subscriptions لإشعارات الهاتف، وapp_secrets لمفاتيح السيرفر)، ويضيف أي عمود/جدول ناقص في قاعدة قديمة، والعلاقات والفهارس، ويحذف بيانات العرض، ويقفل الجداول عن anon/authenticated. آمن لإعادة التشغيل. آخر نتيجة لازم تكون **31**.

## 2) إضافة المالك
شغّل **[create-owner.sql](create-owner.sql)** بعد تعديل آخر سطر:
- `'YOUR-EMAIL@example.com'` ← بريدك.
- `NULL` ← اتركها لتتولد كلمة مرور قوية تظهر في النتيجة، أو اكتب كلمة مرورك بين علامتي اقتباس (10 أحرف على الأقل).

المالك موجود في Supabase فقط. السكربت ده للمالك الأول فقط ولا يرقّي حساباً موجوداً.

## إضافة أكثر من مالك (من Supabase فقط)
- **[add-owner.sql](add-owner.sql)**: عدّل آخر سطر ← `('NEW-OWNER@example.com', 'الاسم', NULL, false)`.
  - كلمة المرور `NULL` تتولد عشوائياً وتظهر في النتيجة، أو اكتبها (10 أحرف على الأقل).
  - الوسيط الأخير `true` يرقّي حساباً موجوداً بنفس البريد إلى مالك (ويسجّل خروجه من كل الأجهزة).
- **[remove-owner.sql](remove-owner.sql)**: يسحب صلاحية مالك ويرفض لو هو آخر مالك نشط.
- لا توجد أي واجهة في الموقع أو لوحة التحكم لإضافة/سحب مالك — Supabase فقط.

## إشعارات الهاتف (Web Push)
- تعمل تلقائياً: مفاتيح VAPID تتولد مرة واحدة وتُحفظ في جدول `app_secrets` (سيرفر فقط).
- اختياري: ثبّت المفاتيح من Vercel بـ `VAPID_PUBLIC_KEY` و`VAPID_PRIVATE_KEY` و`VAPID_SUBJECT` (`mailto:you@example.com`).
  توليدها: `npx web-push generate-vapid-keys`.
- المستخدم يفعّلها من جرس الإشعارات أو صفحة /notifications. على آيفون لازم إضافة الموقع للشاشة الرئيسية أولاً.
- الأجهزة المنتهية تُحذف تلقائياً، وأقصى 8 أجهزة لكل مستخدم، وتسجيل الخروج يلغي إشعارات الجهاز.

## نسيت كلمة مرور المالك؟
شغّل **[reset-owner-password.sql](reset-owner-password.sql)** بعد كتابة بريد المالك وكلمة المرور الجديدة في آخر سطر. بيغيّر كلمة مرور المالك فقط ويسجّل خروجه من كل الأجهزة.

## تسجيل الدخول كمالك
افتح `https://herfatyspace.vercel.app/login` ← اكتب بريد المالك وكلمة المرور ← هتتحوّل تلقائياً للوحة التحكم `/dashboard`.

## 2ج) تحصين القاعدة (مستحسن جداً)
شغّل **[hardening.sql](hardening.sql)** بعد `full-setup.sql` (وكل مرة تضيف جداول جديدة):
- يفعّل RLS على **كل** جداول `public` الحالية والمستقبلية (بلا سياسات = رفض افتراضي).
- يسحب كل الصلاحيات على الجداول والمتسلسلات والدوال من `anon` و`authenticated` و`PUBLIC`، ويسحب `USAGE` على `schema public`.
- يضبط `Default Privileges` so أي كائن جديد يولد مقفول تلقائياً.
- مهلات للأدوار العامة: `statement_timeout=5s`، `lock_timeout=5s`، `idle_in_transaction_session_timeout=10s`، و`search_path = pg_catalog, pg_temp`.
- **تحذير:** لا تستخدم `FORCE ROW LEVEL SECURITY` — التطبيق يتصل بدور مالك الجداول (رابط Transaction pooler) ووقتها هيقفل على نفسه.
- آخر الملف ٥ استعلامات تحقق: كل النتائج لازم تكون **0**.

## 3) Vercel
- `DATABASE_URL` = رابط **Transaction pooler** من Supabase (Project Settings › Database › Connection string › Transaction، المنفذ `6543`) مع كلمة مرور قاعدة البيانات.
- `NEXT_PUBLIC_SITE_URL` = `https://herfatyspace.vercel.app`
- ثم **Redeploy**.

## 4) التشخيص
افتح `https://herfatyspace.vercel.app/api/health`:

| status | المعنى والحل |
|---|---|
| `ok` | كل شيء يعمل |
| `owner_missing` | شغّل create-owner.sql |
| `schema_missing` | شغّل full-setup.sql |
| `connection_failed` | رابط DATABASE_URL خطأ — استخدم Transaction pooler (6543) وتأكد من كلمة المرور |
| `missing_database_url` | أضف DATABASE_URL في Vercel ثم Redeploy |

إعادة توليد الملف بعد تعديل المخطط: `node scripts/build-full-setup.mjs`.
