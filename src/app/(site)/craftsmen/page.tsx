import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdBanner } from "@/components/ad-banner";
import { CraftsmanCard } from "@/components/craftsman-card";
import { Icon, IconBadge } from "@/components/icons";
import { NearestButton } from "@/components/nearest-button";
import { Reveal } from "@/components/reveal";
import { cachedAds, cachedDirectory, cachedLocations, cachedSpecialties } from "@/lib/cache";
import { cityCoords } from "@/lib/design";

export const metadata: Metadata = {
  title: "دليل الحرفيين",
  description: "ابحث عن أفضل الحرفيين وشركات الصيانة حسب التخصص والمحافظة والمنطقة، وقارن بينهم.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CraftsmenPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const pick = (key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : "");

  const q = pick("q");
  const craft = pick("craft");
  const city = pick("city");
  const area = pick("area");
  const verifiedOnly = pick("verified") === "1";
  const availableOnly = pick("avail") === "1";
  const accountType = pick("type") || "all";
  const latStr = pick("lat");
  const lngStr = pick("lng");
  const sort = (pick("sort") || "top") as
    | "top"
    | "nearest"
    | "new"
    | "price_asc"
    | "price_desc"
    | "experience";

  const [specialties, locations, directoryAds] = await Promise.all([
    cachedSpecialties(true),
    cachedLocations(true),
    cachedAds("directory", 1),
  ]);

  const parsedLat = latStr ? Number(latStr) : undefined;
  const parsedLng = lngStr ? Number(lngStr) : undefined;
  const cityCenter = city && city !== "الكل" ? cityCoords(city) : undefined;
  const userLat =
    Number.isFinite(parsedLat) ? parsedLat : sort === "nearest" ? cityCenter?.lat ?? 30.0444 : undefined;
  const userLng =
    Number.isFinite(parsedLng) ? parsedLng : sort === "nearest" ? cityCenter?.lng ?? 31.2357 : undefined;

  const results = await cachedDirectory({
    q,
    craft,
    city,
    area,
    verifiedOnly,
    availableOnly,
    accountType,
    userLat,
    userLng,
    sort,
  });

  const selectedLocation = locations.find((l) => l.governorate === city);
  const availableAreas = selectedLocation?.areas ?? [];

  const queryString = (overrides: Record<string, string>) => {
    const params = new URLSearchParams();
    const merged: Record<string, string> = {
      q,
      craft,
      city,
      area,
      verified: verifiedOnly ? "1" : "",
      avail: availableOnly ? "1" : "",
      type: accountType,
      lat: latStr,
      lng: lngStr,
      sort,
      ...overrides,
    };
    Object.entries(merged).forEach(([key, value]) => {
      if (
        value &&
        value !== "الكل" &&
        !(key === "sort" && value === "top") &&
        !(key === "type" && value === "all")
      ) {
        params.set(key, value);
      }
    });
    const str = params.toString();
    return str ? `?${str}` : "";
  };

  return (
    <>
      <section className="border-b border-ink/10 bg-sand-2">
        <div className="shell py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="eyebrow">البحث الذكي</span>
              <h1 className="mt-3 text-4xl sm:text-5xl">دليل الحرفيين</h1>
              <p className="mt-3 max-w-2xl leading-8 text-ink-2">
                ابحث بالتخصص والمحافظة والمنطقة، اعرف الأقرب لموقعك، أو أضف الحرفيين للمقارنة قبل
                ما تختار.
              </p>
            </div>
            <Suspense fallback={null}>
              <NearestButton />
            </Suspense>
          </div>

          <form method="get" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-ink-3"
              />
              <input
                name="q"
                defaultValue={q}
                className="input pr-12"
                placeholder="اسم الحرفي، الخدمة، أو المشكلة…"
              />
            </div>

            <select name="craft" defaultValue={craft} className="input">
              <option value="">كل التخصصات</option>
              {specialties.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <select name="city" defaultValue={city} className="input">
              <option value="">كل المحافظات</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.governorate}>
                  {loc.governorate}
                </option>
              ))}
            </select>

            {availableAreas.length ? (
              <select name="area" defaultValue={area} className="input">
                <option value="">كل المناطق</option>
                {availableAreas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            ) : (
              <input name="area" defaultValue={area} className="input" placeholder="المنطقة (مثلاً مدينة نصر)" />
            )}

            <div className="flex gap-2">
              <select name="sort" defaultValue={sort} className="input sm:w-44">
                <option value="top">الترشيحات الذكية</option>
                <option value="nearest">الأقرب لموقعي</option>
                <option value="price_asc">الأقل سعراً</option>
                <option value="price_desc">الأعلى سعراً</option>
                <option value="experience">الأكثر خبرة</option>
                <option value="new">الأحدث</option>
              </select>
              <button type="submit" className="btn btn-primary shrink-0">
                <Icon name="search" className="size-4" />
                ابحث
              </button>
            </div>
          </form>

          {/* Quick Filters */}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href={`/craftsmen${queryString({ craft: "" })}`}
              className={`chip gap-1.5 transition-all hover:border-clay ${
                !craft ? "border-ink bg-ink text-sand" : ""
              }`}
            >
              <Icon name="tools" className="size-3.5" />
              كل التخصصات
            </Link>
            {specialties.map((item) => {
              const active = craft === item.name;
              return (
                <Link
                  key={item.id}
                  href={`/craftsmen${queryString({ craft: item.name })}`}
                  className={`chip gap-1.5 py-1 pr-1.5 pl-3 transition-all hover:-translate-y-0.5 hover:border-clay ${
                    active ? "border-clay bg-clay text-white shadow-soft" : ""
                  }`}
                >
                  {active ? (
                    <span className="grid size-6 place-items-center rounded-full bg-white/20 text-white">
                      <Icon name={item.icon} className="size-3.5" />
                    </span>
                  ) : (
                    <IconBadge name={item.icon} size="sm" tone="auto" className="size-6 rounded-full" />
                  )}
                  <span className="font-semibold">{item.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-3">تصفية سريعة:</span>
            <Link
              href={`/craftsmen${queryString({ verified: verifiedOnly ? "" : "1" })}`}
              className={`chip transition-colors ${verifiedOnly ? "border-ink bg-ink text-sand" : ""}`}
            >
              <Icon name="shield" className="size-3.5 text-clay" />
              الموثّقون فقط
            </Link>
            <Link
              href={`/craftsmen${queryString({ avail: availableOnly ? "" : "1" })}`}
              className={`chip transition-colors ${availableOnly ? "border-olive bg-olive text-white" : ""}`}
            >
              متاح الآن
            </Link>
            <Link
              href={`/craftsmen${queryString({ type: accountType === "company" ? "all" : "company" })}`}
              className={`chip transition-colors ${accountType === "company" ? "border-ink bg-ink text-sand" : ""}`}
            >
              <Icon name="building" className="size-3.5" />
              شركات ومؤسسات صيانة
            </Link>
          </div>
        </div>
      </section>

      <section className="shell py-10">
        {directoryAds.length ? (
          <div className="mb-8">
            <AdBanner ad={directoryAds[0]} />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-3">
            {results.length} حرفي متاح
            {craft ? ` في ${craft}` : ""}
            {city ? ` بـ${city}` : ""}
            {area ? ` (${area})` : ""}
          </p>
          <div className="flex items-center gap-2">
            <Link href="/compare" className="btn btn-outline px-3 py-1.5 text-xs">
              <Icon name="scale" className="size-3.5" />
              صفحة المقارنة
            </Link>
            {q || craft || city || area || verifiedOnly || availableOnly || accountType !== "all" ? (
              <Link href="/craftsmen" className="btn btn-ghost px-3 py-1.5 text-xs">
                <Icon name="close" className="size-3.5" />
                مسح الفلاتر
              </Link>
            ) : null}
          </div>
        </div>

        {results.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((craftsman, index) => (
              <Reveal key={craftsman.id} delay={index * 45}>
                <CraftsmanCard craftsman={craftsman} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border-2 border-dashed border-ink/15 p-14 text-center">
            <Icon name="search" className="mx-auto size-10 text-ink/25" />
            <h2 className="mt-4 text-2xl">مفيش نتائج بالبحث ده</h2>
            <p className="mx-auto mt-2 max-w-md text-ink-2">
              جرّب توسيع المنطقة أو المحافظة، أو اطلب خدمتك في سوق الطلبات وهنوصّلك بأقرب حرفي.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/craftsmen" className="btn btn-outline">
                مسح الفلاتر
              </Link>
              <Link href="/requests" className="btn btn-clay">
                اطلب عرض سعر في السوق
              </Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
