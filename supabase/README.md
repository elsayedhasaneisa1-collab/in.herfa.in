# SQL حِرفتي — خطوات التشغيل

## 1) إنشاء/ترقية قاعدة البيانات
شغّل **[full-setup.sql](full-setup.sql)** كاملاً في Supabase › SQL Editor.
ينشئ الجداول الـ٢٩ (منها media_uploads لروابط الصور)، ويضيف أي عمود/جدول ناقص في قاعدة قديمة، والعلاقات والفهارس، ويحذف بيانات العرض، ويقفل الجداول عن anon/authenticated. آمن لإعادة التشغيل. آخر نتيجة لازم تكون **29**.

## 2) إضافة المالك
شغّل **[create-owner.sql](create-owner.sql)** بعد تعديل آخر سطر:
- `'YOUR-EMAIL@example.com'` ← بريدك.
- `NULL` ← اتركها لتتولد كلمة مرور قوية تظهر في النتيجة، أو اكتب كلمة مرورك بين علامتي اقتباس (10 أحرف على الأقل).

المالك موجود في Supabase فقط. السكربت يرفض إنشاء مالك ثانٍ ولا يرقّي حساباً موجوداً.

## نسيت كلمة مرور المالك؟
شغّل **[reset-owner-password.sql](reset-owner-password.sql)** بعد كتابة بريد المالك وكلمة المرور الجديدة في آخر سطر. بيغيّر كلمة مرور المالك فقط ويسجّل خروجه من كل الأجهزة.

## تسجيل الدخول كمالك
افتح `https://herfatyspace.vercel.app/login` ← اكتب بريد المالك وكلمة المرور ← هتتحوّل تلقائياً للوحة التحكم `/dashboard`.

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
