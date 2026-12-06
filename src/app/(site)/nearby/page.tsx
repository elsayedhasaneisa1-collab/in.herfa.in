import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Icon } from "@/components/icons";
import { LocateButton } from "@/components/locate-button";
import { NearbyMap } from "@/components/nearby-map";
import { GoogleCraftsmenMap } from "@/components/google-map";
import { cachedSpecialties } from "@/lib/cache";
import { getCraftsmen } from "@/lib/safe-data";
import { parseGeoCookie, SEARCH_RADII } from "@/lib/geo";

export const metadata: Metadata = {
  title: "حرفيين بالقرب منك",
  description: "اعثر على الحرفيين الأقرب إليك بموافقتك الاختيارية، مع المسافة التقريبية ونطاق بحث 5 إلى 50 كم وخريطة تفاعلية.",
  alternates: { canonical: "/nearby" },
};

export default async function NearbyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const jar = await cookies();
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

  const cookieGeo = parseGeoCookie(jar.get("hirfa_geo")?.value);
  const lat = pick("lat") ? Number(pick("lat")) : cookieGeo?.lat;
  const lng = pick("lng") ? Number(pick("lng")) : cookieGeo?.lng;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const radius = SEARCH_RADII.includes(Number(pick("radius")) as never) ? Number(pick("radius")) : 10;
  const craft = pick("craft");
  const sort = pick("sort") === "top" ? "top" : "nearest";
  const avail = pick("avail") === "1";

  const specialties = await cachedSpecialties(true);
  const results = hasCoords
    ? await getCraftsmen({
        userLat: lat,
        userLng: lng,
        radiusKm: radius,
        craft: craft || undefined,
        availableOnly: avail,
        sort,
        limit: 40,
      })
    : [];

  const qs = (over: Record<string, string>) => {
    const params = new URLSearchParams();
    const merged: Record<string, string> = {
      lat: hasCoords ? String(lat) : "",
      lng: hasCoords ? String(lng) : "",
      radius: String(radius),
      craft,
      sort,
      avail: avail ? "1" : "",
      ...over,
    };
    Object.entries(merged).forEach(([k, v]) => v && params.set(k, v));
    return `?${params.toString()}`;
  };

  return (
    <section className="shell py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mt-3 text-4xl sm:text-5xl">أقرب حرفي ليك… بالمسافة التقريبية</h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            تحديد موقعك اختياري تماماً وبيتم مرة واحدة بموافقتك، ولا نتتبعك في الخلفية. مواقع
            الحرفيين المعروضة تقريبية (~1 كم) حفاظاً على خصوصيتهم.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LocateButton label={hasCoords ? "تحديث موقعي" : "تحديد موقعي"} />
          <Link href="/craftsmen" className="btn btn-outline">
            البحث يدوياً بالمحافظة
          </Link>
        </div>
      </div>

      {!hasCoords ? (
        <div className="card mt-10 p-10 text-center">
          <Icon name="compass" className="mx-auto size-12 text-clay" />
          <h2 className="mt-4 text-2xl">فعّل موقعك عشان نرتبلك الأقرب</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-2">
            أو ابحث يدوياً بالمحافظة والمنطقة والتخصص من الدليل العام.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LocateButton />
            <Link href="/craftsmen" className="btn btn-outline">
              البحث يدوياً
            </Link>
          </div>
        </div>
      ) : (
        <>
          <form method="get" className="card mt-8 grid gap-3 p-4 sm:grid-cols-4">
            <input type="hidden" name="lat" value={lat} />
            <input type="hidden" name="lng" value={lng} />
            <select name="radius" defaultValue={String(radius)} className="input">
              {SEARCH_RADII.map((r) => (
                <option key={r} value={r}>
                  نطاق {r} كم
                </option>
              ))}
            </select>
            <select name="craft" defaultValue={craft} className="input">
              <option value="">كل التخصصات</option>
              {specialties.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
            <select name="sort" defaultValue={sort} className="input">
              <option value="nearest">الأقرب أولاً</option>
              <option value="top">الأعلى تقييماً</option>
            </select>
            <div className="flex items-center gap-2">
              <label className="flex flex-1 items-center gap-2 text-xs font-semibold">
                <input type="checkbox" name="avail" value="1" defaultChecked={avail} className="size-4 accent-clay" />
                متاح الآن
              </label>
              <button type="submit" className="btn btn-primary px-4 py-2 text-xs">
                تطبيق
              </button>
            </div>
          </form>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="card overflow-hidden">
                <div className="table-scroll no-scrollbar">
                <table className="w-full min-w-[520px] text-right text-sm">
                  <thead>
                    <tr className="border-b border-ink/10 bg-sand-2 text-xs text-ink-3">
                      <th className="p-3">الحرفي</th>
                      <th className="p-3">التخصص</th>
                      <th className="p-3">المسافة</th>
                      <th className="p-3">التقييم</th>
                      <th className="p-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {results.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3">
                          <Link href={`/craftsmen/${c.slug}`} className="font-semibold hover:text-clay">
                            {c.name}
                          </Link>
                          {c.availability?.availableNow !== false ? (
                            <span className="ms-2 inline-block size-2 rounded-full bg-olive" title="متاح الآن" />
                          ) : null}
                        </td>
                        <td className="p-3 text-ink-2">{c.craft}</td>
                        <td className="p-3 font-bold text-clay">{c.distanceKm ?? "—"} كم</td>
                        <td className="p-3"><span className="inline-flex items-center gap-1">{(c.ratingTenths / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled /></span></td>
                        <td className="p-3">
                          <Link href={`/craftsmen/${c.slug}`} className="btn btn-outline px-3 py-1.5 text-xs">
                            اطلب
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {!results.length ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-ink-3">
                          مفيش حرفيين داخل نطاق {radius} كم — وسّع النطاق أو جرّب تخصص تاني.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {SEARCH_RADII.map((r) => (
                  <Link key={r} href={qs({ radius: String(r) })} className={`chip ${r === radius ? "border-ink bg-ink text-sand" : ""}`}>
                    {r} كم
                  </Link>
                ))}
                <Link href={`/requests?urgent=1${craft ? `&craft=${encodeURIComponent(craft)}` : ""}`} className="btn btn-clay px-4 py-2 text-xs">
                  اطلب حرفي الآن (عاجل)
                </Link>
              </div>
            </div>

            <GoogleCraftsmenMap
              apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
              center={{ lat: lat!, lng: lng! }}
              zoom={radius <= 10 ? 12 : radius <= 20 ? 10 : 8}
              title="خريطة الحرفيين القريبة منك"
              markers={results
                .filter((c) => c.showOnMap && c.locationConsent)
                .map((c) => ({
                  id: c.id,
                  slug: c.slug,
                  name: c.name,
                  craft: c.craft,
                  lat: c.lat,
                  lng: c.lng,
                  label: c.distanceKm ? `على بعد ${c.distanceKm} كم تقريباً` : undefined,
                }))}
              fallback={
                <NearbyMap
                  center={{ lat: lat!, lng: lng! }}
                  radiusKm={radius}
                  pins={results
                    .filter((c) => c.showOnMap && c.locationConsent)
                    .map((c) => ({
                      id: c.id,
                      slug: c.slug,
                      name: c.name,
                      craft: c.craft,
                      lat: c.lat,
                      lng: c.lng,
                      distanceKm: c.distanceKm,
                      ratingTenths: c.ratingTenths,
                      available: c.availability?.availableNow !== false,
                    }))}
                />
              }
            />
          </div>
        </>
      )}
    </section>
  );
}
