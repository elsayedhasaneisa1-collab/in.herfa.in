-- ===========================================================
-- حِرفتي — ترقية الأمان والصلاحيات (آمنة على بيانات قائمة)
-- شغّلها مرة واحدة بعد drizzle-kit push / schema.sql
-- لا تحذف أي طلب أو دفعة أو سجل.
-- ===========================================================

-- 1) ترقية المالك القديم (admin) إلى OWNER
update public.users set role = 'owner' where role = 'admin';

-- 2) أعضاء الطاقم أصبحوا MODERATOR (بصلاحياتهم المحفوظة في staff)
update public.users set role = 'moderator' where role = 'staff';

-- 3) منح المالك الصلاحيات الكاملة عبر جدول staff (ownerId = نفسه)
insert into public.staff (owner_id, user_id, name, email, role, permissions)
select u.id, u.id, u.name, u.email, 'owner', '[]'::jsonb
from public.users u
where u.role = 'owner'
  and not exists (select 1 from public.staff s where s.user_id = u.id);

-- 4) تنظيف الجلسات المنتهية فقط (يمكن تركه للـ cron)
delete from public.sessions where expires_at < now();

-- 5) فهارس إضافية للأداء (idempotent)
create index if not exists craftsmen_user_idx on public.craftsmen (user_id);
create index if not exists reviews_status_idx on public.reviews (status, created_at);
create index if not exists sreq_customer_idx on public.service_requests (customer_user_id);
create index if not exists sreq_created_idx on public.service_requests (created_at);
create index if not exists payments_status_idx on public.payments (status, created_at);

-- 6) لا أرقام محافظ داخل الكود — تُضاف من لوحة المالك فقط
-- (لا يتم إدخال أي بيانات دفع هنا)
