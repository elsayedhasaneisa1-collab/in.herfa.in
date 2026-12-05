import Link from "next/link";
import { cookies } from "next/headers";
import { AdBanner } from "@/components/ad-banner";
import { LocateButton } from "@/components/locate-button";
import { BusinessCard, DEFAULT_CARD_STYLE } from "@/components/business-card";
import { CardDownload } from "@/components/card-download";
import { CraftsmanCard, Stars } from "@/components/craftsman-card";
import { Icon, IconBadge } from "@/components/icons";
import { PlanCard } from "@/components/plan-card";
import { Reveal } from "@/components/reveal";
import {
  cachedAds,
  cachedDirectory,
  cachedLatestReviews,
  cachedLocations,
  cachedMarketplaceServices,
  cachedPlans,
  cachedRecent,
  cachedSettings,
  cachedSpecialties,
  cachedStats,
  cachedTopRated,
} from "@/lib/cache";
import { getCraftsmen } from "@/lib/data";
import { craftIcon } from "@/lib/design";
import { parseGeoCookie } from "@/lib/geo";

export default async function HomePage() {
  const [
    settings,
    top,
    recent,
    plans,
    reviews,
    stats,
    featuredByCity,
    specialties,
    locations,
    homeAds,
    marketServices,
  ] = await Promise.all([
    cachedSettings(),
    cachedTopRated(6),
    cachedRecent(6),
    cachedPlans(true),
    cachedLatestReviews(6),
    cachedStats(),
    cachedDirectory({ limit: 6, sort: "top" }),
    cachedSpecialties(true),
    cachedLocations(true),
    cachedAds("home", 2),
    cachedMarketplaceServices({ limit: 4 }),
  ]);

  const hero = top[0];
  const showcase = hero ?? featuredByCity[0] ?? null;
  const geo = parseGeoCookie((await cookies()).get("hirfa_geo")?.value);
  const nearest = geo
    ? await getCraftsmen({ userLat: geo.lat, userLng: geo.lng, radiusKm: 20, sort: "nearest", limit: 3 })
    : [];

  return (
    <>
      {/* ------------------------------ HERO ------------------------------ */}
      <section className="grain relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 right-[-10%] size-[38rem] rounded-full bg-clay/12 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-[-20%] left-[-8%] size-[32rem] rounded-full bg-teal/10 blur-[120px]" />

        <div className="shell relative grid items-center gap-12 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:py-20">
          <div>
            <span className="sticker" style={{ transform: "rotate(-2deg)" }}>
              <Icon name="shield" className="size-4 text-clay" />
              {stats.craftsmen}+ حرفي وشركة صيانة موثّقين في {stats.cities} محافظة
            </span>

            <h1 className="mt-6 text-[2.6rem] leading-[1.15] sm:text-6xl lg:text-[4.1rem]">
              {settings.heroTitle}
            </h1>

            <p className="mt-5 max-w-xl text-[17px] leading-9 text-ink-2">{settings.heroSubtitle}</p>

            {/* Quick Smart Search */}
            <form
              action="/craftsmen"
              method="get"
              className="card mt-8 grid gap-2 p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]"
            >
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4.5 -translate-y-1/2 text-ink-3"
                />
                <input
                  name="q"
                  className="input border-0 bg-transparent pr-10 shadow-none focus:shadow-none"
                  placeholder="ابحث عن حرفة أو خدمة أو منطقة…"
                />
              </div>
              <select name="craft" className="input" defaultValue="">
                <option value="">كل التخصصات</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select name="city" className="input" defaultValue="">
                <option value="">كل المحافظات</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.governorate}>
                    {loc.governorate}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-clay shrink-0">
                <Icon name="search" className="size-4" />
                ابحث
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link href="/requests" className="btn btn-primary px-4 py-2 text-xs">
                <Icon name="megaphone" className="size-3.5" />
                اطلب خدمة واستقبل عروض أسعار
              </Link>
              <Link href="/compare" className="btn btn-outline px-4 py-2 text-xs">
                <Icon name="scale" className="size-3.5" />
                قارن الحرفيين
              </Link>
              <span className="text-xs font-semibold text-ink-3">الأكثر طلباً:</span>
              {specialties.slice(0, 5).map((term) => (
                <Link
                  key={term.id}
                  href={`/craftsmen?craft=${encodeURIComponent(term.name)}`}
                  className="chip group gap-1.5 py-1 pr-1.5 pl-3 transition-all hover:-translate-y-0.5 hover:border-clay hover:text-clay"
                >
                  <IconBadge name={term.icon} size="sm" tone="auto" className="size-6 rounded-full" />
                  <span className="font-semibold">{term.name}</span>
                </Link>
              ))}
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-ink/10 pt-6">
              {[
                { value: `${stats.craftsmen}+`, label: "حرفي ومؤسسة" },
                { value: `${stats.services}+`, label: "خدمة بأسعار واضحة" },
                { value: `${stats.rating || 4.8}★`, label: "متوسط التقييم" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="stat-num text-3xl">{stat.value}</p>
                  <p className="mt-1 text-xs text-ink-3">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="relative mx-auto max-w-md">
              <div className="relative overflow-hidden rounded-[2rem] border-2 border-ink bg-ink shadow-pop">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/gallery/work-6.jpg"
                  alt="حرفي بيشتغل في ورشته"
                  className="h-[26rem] w-full object-cover opacity-95"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                <div className="absolute inset-x-6 bottom-6">
                  <p className="font-display text-2xl text-sand">قارن الأسعار والتقييمات قبل ما تختار</p>
                  <p className="mt-1 text-sm text-sand/75">
                    صور وفيديوهات حقيقية من شغل كل حرفي + عروض أسعار شفافة
                  </p>
                </div>
              </div>

              {showcase ? (
                <div className="absolute -bottom-10 -left-4 w-56 rotate-[-4deg] sm:-left-10 sm:w-64">
                  <BusinessCard
                    data={{
                      name: showcase.name,
                      craft: showcase.craft,
                      city: showcase.city,
                      area: showcase.area,
                      phone: showcase.phone,
                      bio: showcase.bio,
                      avatarUrl: showcase.avatarUrl,
                      ratingTenths: showcase.ratingTenths,
                      reviewsCount: showcase.reviewsCount,
                      jobsDone: showcase.jobsDone,
                      slug: showcase.slug,
                      planName: showcase.planName,
                      planBadge: showcase.planBadge,
                    }}
                    style={{
                      ...DEFAULT_CARD_STYLE,
                      accent: showcase.planAccent,
                      icon: "hammer",
                    }}
                    compact
                  />
                </div>
              ) : null}

              <div className="absolute -top-5 -right-3 rotate-6 rounded-2xl border-2 border-ink bg-sand px-4 py-3 shadow-soft">
                <div className="flex items-center gap-2">
                  <Icon name="shield" className="size-5 text-clay" />
                  <span className="text-sm font-bold">موثّق</span>
                </div>
              </div>

              <div className="absolute -top-2 left-2 hidden animate-float rounded-full border border-ink/15 bg-[#fffdf8] px-3 py-2 text-xs font-semibold shadow-soft sm:block">
                <Stars tenths={48} />
                <span className="ms-2 text-ink-3">تقييمات موثّقة</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------- TRUST STRIP --------------------------- */}
      <section className="border-y border-ink/10 bg-sand-2">
        <div className="shell grid gap-4 py-7 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: "shield",
              tone: "clay" as const,
              title: "نظام توثيق حقيقي",
              text: "مراجعة الهوية ومقر الورشة قبل منح شارة التوثيق.",
            },
            {
              icon: "scale",
              tone: "gold" as const,
              title: "مقارنة وعروض أسعار",
              text: "قارن بين الحرفيين في السعر والخبرة واستقبل أكتر من عرض.",
            },
            {
              icon: "compass",
              tone: "teal" as const,
              title: "الأقرب لموقعك",
              text: "ابحث بالتخصص والمحافظة والمنطقة أو فعّل الأقرب ليك.",
            },
            {
              icon: "flag",
              tone: "olive" as const,
              title: "مكافحة الحسابات الوهمية",
              text: "نظام بلاغات فوري ومراجعة مستمرة لحماية العملاء.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 rounded-2xl border border-ink/8 bg-[#fffdf8]/85 p-4 shadow-2xs transition-transform duration-300 hover:-translate-y-0.5"
            >
              <IconBadge name={item.icon} tone={item.tone} size="lg" />
              <span>
                <span className="block font-display text-base font-bold text-ink">{item.title}</span>
                <span className="mt-0.5 block text-xs leading-6 text-ink-3">{item.text}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* --------------------------- NEARBY YOU ---------------------------- */}
      <section className="shell py-14">
        <div className="grid items-center gap-8 rounded-[2rem] border-2 border-ink bg-[#fffdf8] p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="eyebrow">حرفيين بالقرب منك</span>
            <h2 className="mt-3 text-3xl sm:text-4xl">أقرب حرفي متاح… على بعد كيلومترات منك</h2>
            <p className="mt-3 max-w-xl leading-8 text-ink-2">
              بموافقتك الاختيارية نحدد موقعك مرة واحدة، نرتب الحرفيين بالمسافة التقريبية داخل نطاق
              5 إلى 50 كم، ونعرضهم على خريطة تفاعلية — بدون تتبع في الخلفية وبدون نشر عناوين دقيقة.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <LocateButton />
              <Link href="/nearby" className="btn btn-outline">
                <Icon name="compass" className="size-4 text-teal" />
                صفحة بالقرب منك
              </Link>
              <Link href="/emergency" className="btn btn-ghost text-clay">
                <Icon name="zap" className="size-4 text-clay" />
                حرفي طوارئ
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { href: "/estimate", label: "حاسبة التكلفة", icon: "scale" },
                { href: "/challenge", label: "تحدي أفضل حرفي", icon: "medal" },
                { href: "/materials", label: "سوق الخامات", icon: "tools" },
                { href: "/help", label: "مركز المساعدة", icon: "chat" },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="chip gap-1.5 transition-all hover:-translate-y-0.5 hover:border-clay hover:text-clay"
                >
                  <Icon name={l.icon} className="size-3.5 text-clay" />
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {nearest.length ? (
              nearest.map((c) => (
                <Link
                  key={c.id}
                  href={`/craftsmen/${c.slug}`}
                  className="card card-hover flex items-center justify-between gap-3 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-11 overflow-hidden rounded-xl border border-ink/10">
                      {c.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.avatarUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : null}
                    </div>
                    <div>
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs text-ink-3">{c.craft}</p>
                    </div>
                  </div>
                  <span className="font-display text-lg text-clay">{c.distanceKm} كم</span>
                </Link>
              ))
            ) : (
              <div className="card dotted p-8 text-center">
                <Icon name="pin" className="mx-auto size-8 text-clay" />
                <p className="mt-3 font-semibold">فعّل موقعك وشوف الأقرب ليك فوراً</p>
                <p className="mt-1 text-xs text-ink-3">أو ابحث يدوياً بالمحافظة والمنطقة من الدليل.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* --------------------------- SPONSORED AD -------------------------- */}
      {homeAds.length ? (
        <section className="shell pt-10">
          <AdBanner ad={homeAds[0]} />
        </section>
      ) : null}

      {/* ------------------------------ CRAFTS ----------------------------- */}
      <section id="crafts" className="shell scroll-mt-24 py-16">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="eyebrow">التخصصات</span>
            <h2 className="mt-3 text-3xl sm:text-4xl">اختار التخصص… وشوف أمهر الحرفيين القريبين منك</h2>
            <p className="mt-3 max-w-xl text-ink-2">
              كل تخصص بيضم حرفيين وشركات صيانة متاحين بالمحافظة والمنطقة.
            </p>
          </div>
          <Link href="/craftsmen" className="btn btn-outline">
            كل الحرفيين
            <Icon name="arrowLeft" className="size-4" />
          </Link>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {specialties.map((craft, index) => (
            <Reveal key={craft.id} delay={index * 35}>
              <Link
                href={`/craftsmen?craft=${encodeURIComponent(craft.name)}`}
                className="group relative block overflow-hidden rounded-2xl border border-ink/12 bg-ink shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-pop"
              >
                <div className="relative h-44 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={craft.photo}
                    alt={craft.name}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/10" />
                  <span className="absolute right-3.5 top-3.5 grid size-11 place-items-center rounded-2xl border border-sand/25 bg-ink/75 text-clay-2 shadow-soft backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-clay group-hover:bg-clay group-hover:text-white">
                    <Icon name={craft.icon} className="size-5.5" />
                  </span>
                </div>
                <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2">
                  <div>
                    <span className="block font-display text-lg font-bold text-sand">
                      {craft.name}
                    </span>
                    <span className="text-[11px] text-sand/70">حرفيون وشركات معتمدة</span>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-sand/30 bg-sand/10 text-sand backdrop-blur-xs transition-all duration-300 group-hover:-translate-x-1 group-hover:border-clay group-hover:bg-clay">
                    <Icon name="arrowLeft" className="size-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------ TOP CRAFTSMEN --------------------- */}
      <section className="bg-ink py-16 text-sand">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow text-sand/60">الترشيحات الذكية</span>
              <h2 className="mt-3 text-3xl text-sand sm:text-4xl">أبرز الحرفيين اللي الناس مدحتهم</h2>
              <p className="mt-3 max-w-xl text-sand/70">
                الترتيب على حسب التوثيق، تقييم العملاء، عدد الأعمال المنفذة، وسرعة الرد.
              </p>
            </div>
            <Link href="/craftsmen" className="btn btn-white">
              شوف كل الحرفيين
              <Icon name="arrowLeft" className="size-4" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {top.map((craftsman, index) => (
              <Reveal key={craftsman.id} delay={index * 55}>
                <div className="h-full [&>div]:border-sand/15 [&>div]:bg-sand/5 [&>div]:text-sand [&>div_p]:text-sand/85">
                  <CraftsmanCard craftsman={craftsman} rank={index + 1} />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------- SERVICES MARKETPLACE ------------------- */}
      {marketServices.length ? (
        <section className="shell py-16">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">سوق الخدمات</span>
              <h2 className="mt-3 text-3xl sm:text-4xl">خدمات بأسعار واضحة جاهزة للطلب</h2>
              <p className="mt-3 max-w-xl text-ink-2">
                أو تقدر تطلب عرض سعر لمشكلتك مع إرفاق الصور وتستقبل عروض الحرفيين.
              </p>
            </div>
            <Link href="/requests" className="btn btn-clay">
              <Icon name="megaphone" className="size-4" />
              ادخل سوق الخدمات
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {marketServices.map((row) => (
              <Link
                key={row.service.id}
                href={`/craftsmen/${row.craftsmanSlug}`}
                className="card card-hover group flex flex-col p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/12 bg-sand/70 py-1 pr-1.5 pl-3 text-[11px] font-semibold text-ink">
                    <IconBadge
                      name={craftIcon(row.craft)}
                      size="sm"
                      tone="auto"
                      className="size-6 rounded-full"
                    />
                    {row.craft}
                  </span>
                  <span className="rounded-full bg-clay/12 px-2.5 py-1 text-xs font-bold text-clay">
                    {row.service.price.toLocaleString("ar-EG")} ج.م
                  </span>
                </div>
                <h3 className="mt-3.5 text-lg transition-colors group-hover:text-clay">
                  {row.service.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-6 text-ink-3">
                  {row.service.description}
                </p>
                <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-3.5 text-xs text-ink-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Icon name="shield" className="size-3.5 text-clay" />
                    {row.craftsmanName}
                  </span>
                  <span className="flex items-center gap-1 text-ink-3">
                    <Icon name="pin" className="size-3.5 text-teal" />
                    {row.city}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* ------------------------------ RECENT ----------------------------- */}
      <section className="border-t border-ink/10 bg-sand-2 py-16">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">جدد على {settings.siteName}</span>
              <h2 className="mt-3 text-3xl sm:text-4xl">حرفيون وشركات انضموا حديثاً</h2>
            </div>
            <Link href="/craftsmen?sort=new" className="btn btn-outline">
              الأحدث
              <Icon name="arrowLeft" className="size-4" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((craftsman, index) => (
              <Reveal key={craftsman.id} delay={index * 55}>
                <CraftsmanCard craftsman={craftsman} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ BUSINESS CARD ---------------------- */}
      <section id="card" className="shell scroll-mt-24 py-16">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="mx-auto max-w-sm">
              {showcase ? (
                <>
                  <BusinessCard
                    data={{
                      name: showcase.name,
                      craft: showcase.craft,
                      city: showcase.city,
                      area: showcase.area,
                      phone: showcase.phone,
                      bio: showcase.bio,
                      avatarUrl: showcase.avatarUrl,
                      ratingTenths: showcase.ratingTenths,
                      reviewsCount: showcase.reviewsCount,
                      jobsDone: showcase.jobsDone,
                      slug: showcase.slug,
                      planName: showcase.planName,
                      planBadge: showcase.planBadge,
                    }}
                    style={{
                      ...DEFAULT_CARD_STYLE,
                      accent: showcase.planAccent,
                      font: "reem",
                      pattern: "arc",
                    }}
                  />
                  <div className="mt-5">
                    <CardDownload
                      data={{
                        name: showcase.name,
                        craft: showcase.craft,
                        city: showcase.city,
                        area: showcase.area,
                        phone: showcase.phone,
                        bio: showcase.bio,
                        avatarUrl: showcase.avatarUrl,
                        ratingTenths: showcase.ratingTenths,
                        reviewsCount: showcase.reviewsCount,
                        jobsDone: showcase.jobsDone,
                        slug: showcase.slug,
                        planName: showcase.planName,
                        planBadge: showcase.planBadge,
                      }}
                      style={{
                        ...DEFAULT_CARD_STYLE,
                        accent: showcase.planAccent,
                        font: "reem",
                        pattern: "arc",
                      }}
                    />
                  </div>
                </>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <span className="eyebrow">بطاقة الحرفي الرقمية</span>
            <h2 className="mt-3 text-3xl sm:text-4xl">كل حرفي عنده بطاقة جاهزة للمشاركة</h2>
            <p className="mt-4 text-[17px] leading-9 text-ink-2">
              شوف بطاقة الحرفي الموثّقة وفيها صورته وتخصصه وتقييمه، أو نزّلها PNG وابعتها لأي حد
              محتاج شغله على واتساب وفيسبوك وتيك توك.
            </p>

            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: "image",
                  tone: "clay" as const,
                  title: "صور وفيديو من شغله",
                  text: "معرض أعمال متكامل قبل ما تختار",
                },
                {
                  icon: "star",
                  tone: "gold" as const,
                  title: "تقييمات بعد انتهاء الخدمة",
                  text: "نجوم وتقييمات من عملاء فعليين",
                },
                {
                  icon: "calendar",
                  tone: "teal" as const,
                  title: "مواعيد التوفر",
                  text: "اعرف الأيام والساعات المتاحة",
                },
                {
                  icon: "pin",
                  tone: "olive" as const,
                  title: "محافظة ومنطقة",
                  text: "وصول سريع لأقرب حرفي ليك",
                },
              ].map((item) => (
                <li
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-ink/8 bg-[#fffdf8] p-3.5 shadow-2xs"
                >
                  <IconBadge name={item.icon} tone={item.tone} size="md" />
                  <span>
                    <span className="block font-semibold text-ink">{item.title}</span>
                    <span className="text-xs leading-6 text-ink-3">{item.text}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/craftsmen" className="btn btn-primary">
                دور على حرفي دلوقتي
                <Icon name="arrowLeft" className="size-4" />
              </Link>
              <Link href="/requests" className="btn btn-outline">
                اطلب عروض أسعار
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------ PRICING ---------------------------- */}
      <section id="pricing" className="border-t border-ink/10 bg-sand-2 py-16">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">الباقات والاشتراكات</span>
              <h2 className="mt-3 text-3xl sm:text-4xl">باقات للحرفيين، الظهور المميز، والشركات</h2>
              <p className="mt-3 max-w-2xl text-ink-2">
                حساب مجاني للبدء، باقات احترافية للحرفيين، باقات تصدر نتائج البحث، وباقات خاصة
                لمؤسسات الصيانة والشركات.
              </p>
            </div>
            <Link href="/pricing" className="btn btn-outline">
              مقارنة كل الباقات
              <Icon name="arrowLeft" className="size-4" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {plans.slice(0, 4).map((plan, index) => (
              <Reveal key={plan.id} delay={index * 60}>
                <PlanCard plan={plan} highlight={plan.featured} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ REVIEWS ---------------------------- */}
      {reviews.length ? (
        <section id="reviews" className="bg-ink py-16 text-sand">
          <div className="shell">
            <Reveal className="text-center">
              <span className="eyebrow justify-center text-sand/60">آراء العملاء</span>
              <h2 className="mt-3 text-3xl text-sand sm:text-4xl">تجارب حقيقية بعد انتهاء الخدمة</h2>
            </Reveal>

            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((row, index) => (
                <Reveal key={row.review.id} delay={index * 55}>
                  <figure className="h-full rounded-3xl border border-sand/15 bg-sand/5 p-6">
                    <div className="flex items-center justify-between">
                      <Icon name="quote" className="size-7 text-clay-2" />
                      {row.review.verifiedJob ? (
                        <span className="rounded-full bg-olive/20 px-2.5 py-0.5 text-[10px] font-bold text-sand">
                          خدمة مكتملة ✓
                        </span>
                      ) : null}
                    </div>
                    <blockquote className="mt-3 leading-8 text-sand/85">{row.review.comment}</blockquote>
                    <figcaption className="mt-5 flex items-center justify-between border-t border-sand/10 pt-4">
                      <span className="font-semibold">{row.review.authorName}</span>
                      <Link
                        href={`/craftsmen/${row.craftsmanSlug}`}
                        className="text-sm text-clay-2 underline-offset-4 hover:underline"
                      >
                        {row.craftsmanName} • {row.craft}
                      </Link>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ------------------------------ FINAL CTA -------------------------- */}
      <section className="shell py-20">
        <div className="grain relative overflow-hidden rounded-[2.5rem] bg-ink px-8 py-14 text-center text-sand">
          <div className="pointer-events-none absolute inset-0 opacity-20 dotted" />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl">محتاج شغل يتعمل في بيتك أو شركتك؟</h2>
            <p className="mx-auto mt-3 max-w-xl leading-8 text-sand/70">
              اوصف المشكلة وارفق صورة، واستقبل عروض أسعار من حرفيين موثّقين في منطقتك وقارن بينهم
              قبل ما تختار.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/requests" className="btn btn-clay text-base">
                <Icon name="megaphone" className="size-5" />
                اطلب خدمة الآن
              </Link>
              <Link href="/craftsmen" className="btn btn-white text-base">
                تصفح دليل الحرفيين
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
