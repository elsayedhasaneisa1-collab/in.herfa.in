import type { Metadata } from "next";
import Link from "next/link";
import { AdBanner } from "@/components/ad-banner";
import { CompoundGroupDealBuilder } from "@/components/group-deal-builder";
import { Icon } from "@/components/icons";
import { RequestForm } from "@/components/request-form";
import { getCurrentUser } from "@/lib/auth";
import {
  cachedAds,
  cachedLocations,
  cachedMarketplaceServices,
  cachedOpenRequests,
  cachedSpecialties,
} from "@/lib/cache";
import { REQUEST_STATUS_MAP } from "@/lib/design";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "سوق الخدمات وطلبات عروض الأسعار",
  description: "اطلب خدمة مع وصف المشكلة وإرفاق الصور واستقبل عروض أسعار من الحرفيين، أو تصفح الخدمات الجاهزة.",
};

export default async function RequestsMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const craft = typeof sp.craft === "string" ? sp.craft : "";
  const city = typeof sp.city === "string" ? sp.city : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const urgent = sp.urgent === "1";
  const budgetMin = typeof sp.budgetMin === "string" ? sp.budgetMin : "";
  const budgetMax = typeof sp.budgetMax === "string" ? sp.budgetMax : "";

  const [user, specialties, locations, openRequests, services, marketAds] = await Promise.all([
    getCurrentUser(),
    cachedSpecialties(true),
    cachedLocations(true),
    cachedOpenRequests({ craft, city, limit: 18 }),
    cachedMarketplaceServices({ q, craft, city, limit: 24 }),
    cachedAds("marketplace", 1),
  ]);

  return (
    <>
      <section className="border-b border-ink/10 bg-sand-2">
        <div className="shell py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="mt-3 text-4xl sm:text-5xl">اطلب خدمة… واستقبل عروض أسعار</h1>
              <p className="mt-3 max-w-2xl leading-8 text-ink-2">
                اوصف مشكلتك وأرفق صورها مرة واحدة، والحرفيون الموثّقون في منطقتك هيبعتولك عروض
                الأسعار والمدة المناسبة عشان تختار الأفضل.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/track" className="btn btn-outline">
                <Icon name="clock" className="size-4" />
                متابعة طلب بكود
              </Link>
              {user?.role === "craftsman" ? (
                <Link href="/dashboard/market" className="btn btn-primary">
                  قدّم عروض أسعار (لوحة الحرفي)
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-12">
        {marketAds.length ? (
          <div className="mb-10">
            <AdBanner ad={marketAds[0]} />
          </div>
        ) : null}

        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Post a new Service Request */}
          <div className="card p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-clay/12 text-clay">
                <Icon name="megaphone" className="size-5" />
              </span>
              <div>
                <h2 className="text-2xl">{urgent ? "طلب عاجل — اطلب حرفي الآن" : "انشر طلب خدمة جديد"}</h2>
                <p className="text-xs text-ink-3">مجاني بالكامل — بدون أي التزام قبل اختيار العرض</p>
              </div>
            </div>

            <div className="mt-6">
              {user ? (
                <RequestForm
                specialties={specialties.map((s) => ({ name: s.name }))}
                locations={locations.map((l) => ({ governorate: l.governorate, areas: l.areas }))}
                defaultName={user?.name ?? ""}
                defaultPhone={user?.phone ?? ""}
                defaultCity={user?.city ?? ""}
                defaultCraft={craft}
                defaultBudgetMin={budgetMin}
                defaultBudgetMax={budgetMax}
                defaultUrgent={urgent}
                />
              ) : (
                <div className="card space-y-3 p-6 text-center sm:p-8">
                  <h2 className="text-xl">سجّل الدخول عشان تنشر طلبك</h2>
                  <p className="mx-auto max-w-prose text-sm leading-7 text-ink-2">
                    الطلبات بتظهر لكل زوار الموقع، فلازم تكون مرتبطة بحساب حقيقي باسمك ورقمك —
                    التسجيل مجاني، وطلبك يفضل متابع من حسابك مع كود تتبّع.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link href="/login?next=/requests" className="btn btn-clay">تسجيل الدخول</Link>
                    <Link href="/register" className="btn btn-outline">افتح حساب عميل</Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Open Marketplace Requests */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl">طلبات عملاء مفتوحة ({openRequests.length})</h2>
              <Link href="/track" className="text-sm font-semibold text-clay">
                تتبع طلبك
              </Link>
            </div>

            <div className="space-y-3">
              {openRequests.map((req) => {
                const st = REQUEST_STATUS_MAP[req.status] ?? REQUEST_STATUS_MAP.open;
                return (
                  <div key={req.id} className="card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="chip text-micro">{req.craft}</span>
                      <span className={`chip text-micro ${st.tone}`}>{st.label}</span>
                    </div>
                    <h3 className="mt-3 text-lg">{req.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-ink-2">{req.description}</p>

                    {req.attachments.length ? (
                      <div className="mt-3 flex gap-2">
                        {req.attachments.slice(0, 3).map((src, i) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={i}
                            src={src}
                            alt=""
                            loading="lazy"
                            className="size-14 rounded-xl border border-ink/10 object-cover"
                          />
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3 text-xs text-ink-3">
                      <span className="flex items-center gap-1">
                        <Icon name="pin" className="size-3.5 text-clay" />
                        {req.city}
                        {req.area ? ` — ${req.area}` : ""}
                      </span>
                      <span>
                        {req.budgetMax > 0
                          ? `الميزانية: ${req.budgetMin}–${req.budgetMax} ج.م`
                          : "حسب العرض"}
                      </span>
                      <span className="font-bold text-ink">{req.quotesCount} عروض سعر</span>
                      <span>{timeAgo(req.createdAt)}</span>
                    </div>
                  </div>
                );
              })}
              {!openRequests.length ? (
                <div className="card p-8 text-center text-ink-3">
                  مفيش طلبات مفتوحة بالتخصص ده حالياً — انشر طلبك فوق!
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Compound & Building Neighbors Group Deal Builder */}
        <CompoundGroupDealBuilder />
      </section>

      {/* Priced Services Catalog */}
      <section className="border-t border-ink/10 bg-sand-2 py-14">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="mt-3 text-3xl">خدمات حرفية بأسعار محددة</h2>
            </div>
            <form method="get" className="flex flex-wrap gap-2">
              <input
                name="q"
                defaultValue={q}
                placeholder="ابحث عن خدمة…"
                className="input w-48"
              />
              <select name="craft" defaultValue={craft} className="input w-40">
                <option value="">كل التخصصات</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select name="city" defaultValue={city} className="input w-36">
                <option value="">كل المحافظات</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.governorate}>
                    {l.governorate}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary px-4 py-2 text-xs">
                تصفية
              </button>
            </form>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((row) => (
              <Link
                key={row.service.id}
                href={`/craftsmen/${row.craftsmanSlug}`}
                className="card card-hover flex flex-col p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="chip text-micro">{row.craft}</span>
                  <span className="rounded-full bg-clay/10 px-2.5 py-1 text-xs font-bold text-clay">
                    {row.service.price.toLocaleString("ar-EG-u-nu-latn")} ج.م
                  </span>
                </div>
                <h3 className="mt-3 text-lg">{row.service.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-6 text-ink-3">
                  {row.service.description}
                </p>
                <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-3 text-xs text-ink-2">
                  <span className="flex items-center gap-1 font-semibold">
                    {row.craftsmanName}
                    {row.verified ? <Icon name="shield" className="size-3.5 text-clay" /> : null}
                  </span>
                  <span>{row.city}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
