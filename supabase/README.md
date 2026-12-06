# ملفات قاعدة البيانات (Supabase)

كل الملفات SQL عادي يُلصق في **Supabase › SQL Editor › New query** ثم **Run**، وكلها آمنة للتكرار.

| الترتيب | الملف | ماذا يفعل |
|---|---|---|
| 1 | `schema.sql` | ينشئ كل الجداول والعلاقات والفهارس. على قاعدة قائمة يضيف الناقص فقط ولا يحذف أي بيانات. |
| 2 | `cleanup-demo.sql` | يحذف الحرفيين العشرة التجريبيين والعميلة والطلبات والإعلانات التجريبية. |
| 3 | `add-owner.sql` | يحوّل حسابك إلى مالك المنصة (أو استخدم `node scripts/create-owner.mjs`). |

- بعد إضافة مالكك، أعد تشغيل `cleanup-demo.sql` ليحذف الحساب الافتراضي `admin@hirfa.eg` (كلمة سره منشورة).
- `schema.sql` ملف مولَّد من `src/db/schema.ts`: `node scripts/generate-supabase-sql.mjs`.
- `seed.sql` لم يعد يحتوي بيانات. `security-migration.sql` و`rls.sql` من النسخة السابقة ولم يتغيرا.
