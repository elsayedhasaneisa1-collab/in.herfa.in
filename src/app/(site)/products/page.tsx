import Link from "next/link";
import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { cachedProducts } from "@/lib/market";
import { cachedLocations } from "@/lib/cache";
import { timeAgo } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "سوق المنتجات — حِرفتي",
  description:
    "منتجات handmade وخامات وقطع جاهزة من الحرفيين والعملاء: صور حقيقية، سعر واضح، لايك وتعليق وحفظ وشراء مباشر.",
};

type Params = { q?: string; city?: string; sort?: string; page?: string };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 60);
  const city = (sp.city ?? "").slice(0, 60);
  const SORTS = ["new", "price-asc", "price-desc", "liked"] as const;
  const sort = SORTS.includes(sp.sort as (typeof SORTS)[number])
    ? (sp.sort as (typeof SORTS)[number])
    : "new";
  const page = Math.max(1, Number(sp.page) || 1);

  const [user, { items, total, pages }, locations] = await Promise.all([
    getCurrentUser(),
    cachedProducts({ q, city, sort, limit: 24, page }),
    cachedLocations(true),
  ]);

  const query = (next: Partial<Params>) => {
    const params = new URLSearchParams();
    const merged = { q, city, sort, page: String(page), ...next };
    for (const [key, value] of Object.entries(merged)) {
      if (value && value !== "new" && !(key === "page" && value === "1")) params.set(key, String(value));
    }
    return `/products${params.toString() ? `?${params}` : ""}`;
  };

  return (
    <section className="shell py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl">سوق المنتجات</h1>
          <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2">
            منتجات وخامات وقطع جاهزة من حرفيين وعملاء حقيقيين. كل منتج له صوره وتفاصيله وسعره،
            وتقدر تعمل إعجاب، تعلّق، تحفظه في المفضلة، أو تطلب شراءه مباشرة.
          </p>
        </div>
        {user ? (
          <Link href="/dashboard/products" className="btn btn-clay px-4 py-2.5 text-sm">
            <Icon name="megaphone" className="size-4" />
            انشر منتج للبيع
          </Link>
        ) : (
          <Link href="/login?next=/dashboard/products" className="btn btn-outline px-4 py-2.5 text-sm">
            <Icon name="logout" className="size-4" />
            سجّل الدخول عشان تنشر
          </Link>
        )}
      </div>

      <form method="get" className="card mt-6 grid gap-3 p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
        <label className="min-w-0">
          <span className="label">ابحث</span>
          <input name="q" defaultValue={q} maxLength={60} className="input" placeholder="اسم المنتج أو وصفه" />
        </label>
        <label className="min-w-0">
          <span className="label">المحافظة</span>
          <select name="city" defaultValue={city} className="input">
            <option value="">كل المحافظات</option>
            {locations.map((location) => (
              <option key={location.governorate} value={location.governorate}>
                {location.governorate}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className="label">الترتيب</span>
          <select name="sort" defaultValue={sort} className="input">
            <option value="new">الأحدث</option>
            <option value="liked">الأكثر إعجاباً</option>
            <option value="price-asc">السعر: من الأقل</option>
            <option value="price-desc">السعر: من الأعلى</option>
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="btn btn-primary w-full px-4 py-2.5 text-sm sm:w-auto">
            <Icon name="search" className="size-4" />
            تطبيق
          </button>
        </div>
      </form>

      <p className="mt-4 text-micro text-ink-3">
        <span className="tabular-nums">{total}</span> منتج متاح
        {q ? ` لبحث «${q}»` : ""}
        {city ? ` في ${city}` : ""}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.id} className="card card-hover flex min-w-0 flex-col overflow-hidden">
            <Link href={`/products/${item.id}`} className="block">
              {Array.isArray(item.images) && item.images.length ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.images[0]}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="aspect-4/3 w-full object-cover"
                />
              ) : (
                <div className="dotted aspect-4/3 w-full bg-sand-2" />
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
              <Link href={`/products/${item.id}`} className="min-w-0">
                <h2 className="truncate text-base font-bold">{item.title}</h2>
              </Link>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-ink-3">
                <span className="inline-flex items-center gap-1">
                  <Icon name="idcard" className="size-3.5 text-clay" />
                  <span className="max-w-40 truncate">{item.sellerName}</span>
                </span>
                {item.city ? (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="pin" className="size-3.5 text-clay" />
                    <span className="truncate">{item.city}</span>
                    {item.area ? ` — ${item.area}` : ""}
                  </span>
                ) : null}
                <span>{timeAgo(item.createdAt)}</span>
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                <strong className="font-display text-lg text-clay tabular-nums">
                  {item.price > 0 ? `${item.price.toLocaleString("ar-EG-u-nu-latn")} ج.م` : "حسب الاتفاق"}
                </strong>
                <span className="flex flex-wrap items-center gap-2 text-micro text-ink-3 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Icon name="heart" className="size-3.5 text-olive" />
                    {item.likes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Icon name="close" className="size-3.5" />
                    {item.dislikes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Icon name="chat" className="size-3.5" />
                    {item.commentsCount}
                  </span>
                </span>
              </div>
              <Link href={`/products/${item.id}`} className="btn btn-outline mt-1 w-full px-3 py-2 text-xs">
                <Icon name="eye" className="size-4" />
                التفاصيل والشراء
              </Link>
            </div>
          </article>
        ))}
      </div>

      {!items.length ? (
        <div className="card mt-6 space-y-2 p-10 text-center">
          <Icon name="grid" className="mx-auto size-8 text-ink/25" />
          <h2 className="text-xl">مفيش منتجات مطابقة دلوقتي</h2>
          <p className="text-sm text-ink-3">
            غيّر كلمة البحث أو المحافظة، أو كن أول من ينشر منتج في السوق.
          </p>
        </div>
      ) : null}

      {pages > 1 ? (
        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
          {page > 1 ? (
            <Link className="btn btn-outline px-3 py-2 text-xs" href={query({ page: String(page - 1) })}>
              السابق
            </Link>
          ) : null}
          <span className="tabular-nums text-ink-3">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link className="btn btn-outline px-3 py-2 text-xs" href={query({ page: String(page + 1) })}>
              التالي
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
