-- ترقية قاعدة قائمة: ربط التقييم بحساب العميل (التقييم يتطلب تسجيل الدخول).
alter table public.reviews
  add column if not exists author_user_id integer references public.users(id) on delete set null;
create index if not exists reviews_author_user_idx on public.reviews (author_user_id);
-- حالات حساب الحرفي: active | pending | rejected | suspended | banned (عمود status نصّي، لا يحتاج تعديل).
