import type { Metadata } from "next";
import { safeImageUrl } from "@/lib/security";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { CRAFTS, GOVERNORATES_SEED } from "@/lib/design";
import { listProducts } from "@/lib/store";

export const metadata: Metadata = {
  title: "متجر حِرفتي",
  description: "منتجات وأدوات وشغل يدوي يعرضه حرفيين وعملاء حِرفتي للبيع.",
  alternates: { canonical: "/shop" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 60);
  const category = one(sp.category).slice(0, 40);
  const city = one(sp.city).slice(0, 40);
  const [user, rows] = await Promise.all([getCurrentUser(), listProducts({ q, category, city }).catch(() => [])]);

  return (
    <section className="shell py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-4xl">متجر حِرفتي</h1>
          <p className="mt-2 max-w-2xl leading-8 text-ink-2">منتجات وأدوات وشغل يدوي من أعضاء المنصة. اطلب الشراء والبائع هيتواصل معاك مباشرة.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user ? (
            <>
              <Link href="/shop/mine" className="btn btn-outline">
                <Icon name="briefcase" className="size-4" /> متجري
              </Link>
              <Link href="/shop/new" className="btn btn-clay">
                <Icon name="plus" className="size-4" /> انشر منتج
              </Link>
            </>
          ) : (
            <Link href="/login?next=/shop" className="btn btn-clay">سجّل دخولك لنشر منتج</Link>
          )}
        </div>
      </div>

      <form className="mt-6 grid gap-2 sm:grid-cols-[1fr_12rem_12rem_auto]" role="search">
        <label className="sr-only" htmlFor="shop-q">ابحث في المتجر</label>
        <input id="shop-q" name="q" defaultValue={q} className="input" placeholder="ابحث: شنيور، باب خشب، طقم سباكة…" />
        <select name="category" defaultValue={category} className="input" aria-label="القسم">
          <option value="">كل الأقسام</option>
          {CRAFTS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
        <select name="city" defaultValue={city} className="input" aria-label="المحافظة">
          <option value="">كل المحافظات</option>
          {GOVERNORATES_SEED.map((g) => <option key={g.governorate} value={g.governorate}>{g.governorate}</option>)}
        </select>
        <button className="btn btn-primary justify-center">
          <Icon name="search" className="size-4" /> بحث
        </button>
      </form>

      {rows.length ? (
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {rows.map(({ product: p, sellerName }) => (
            <li key={p.id} className="min-w-0">
              <Link href={`/shop/${p.id}`} className="card group block h-full overflow-hidden transition-transform hover:-translate-y-0.5">
                <div className="aspect-square overflow-hidden bg-sand-2">
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={safeImageUrl(p.images[0])} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : null}
                </div>
                <div className="space-y-1 p-3">
                  <p className="line-clamp-2 text-sm font-semibold leading-6">{p.title}</p>
                  <p className="font-bold text-clay tabular-nums">{p.price.toLocaleString("ar-EG")} ج.م</p>
                  <p className="flex min-w-0 items-center justify-between gap-2 text-xs text-ink-3">
                    <span className="truncate">{sellerName}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                      <Icon name="heart" className="size-3.5" /> {p.likes.toLocaleString("ar-EG")}
                    </span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 rounded-3xl bg-sand-2 p-10 text-center">
          <p className="text-lg font-semibold">مفيش منتجات مطابقة لسه</p>
          <p className="mt-1 text-sm text-ink-3">جرّب بحث تاني، أو كن أول واحد ينشر منتج.</p>
        </div>
      )}
    </section>
  );
}
