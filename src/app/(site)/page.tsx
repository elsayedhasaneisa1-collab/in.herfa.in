import Link from "next/link";
import { cookies } from "next/headers";
import { AdBanner } from "@/components/ad-banner";
import { LocateButton } from "@/components/locate-button";
import { BusinessCard, DEFAULT_CARD_STYLE } from "@/components/business-card";
import { CardDownload } from "@/components/card-download";
import { CraftsmanCard, Stars } from "@/components/craftsman-card";
import { Icon, IconBadge } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { SmartHeroSearch } from "@/components/smart-hero-search";
import {
  cachedAds,
  cachedJobBoard,
  cachedShopProducts,
  cachedDirectory,
  cachedLatestReviews,
  cachedLocations,
  cachedMarketplaceServices,
  cachedRecent,
  cachedRecentWorks,
  cachedSettings,
  cachedSpecialties,
  cachedStats,
  cachedTopRated,
} from "@/lib/cache";
import { getCraftsmen } from "@/lib/safe-data";
import { timeAgo } from "@/lib/utils";
import { safeImageUrl } from "@/lib/security";
import { craftIcon } from "@/lib/design";
import { parseGeoCookie } from "@/lib/geo";

export default async function HomePage() {
  const [
    settings,
    top,
    recent,
    works,
    reviews,
    stats,
    featuredByCity,
    specialties,
    locations,
    homeAds,
    marketServices,
    shopProducts,
    jobBoard,
  ] = await Promise.all([
    cachedSettings(),
    cachedTopRated(6),
    cachedRecent(6),
    cachedRecentWorks(8),
    cachedLatestReviews(6),
    cachedStats(),
    cachedDirectory({ limit: 6, sort: "top" }),
    cachedSpecialties(true),
    cachedLocations(true),
    cachedAds("home", 2),
    cachedMarketplaceServices({ limit: 4 }),
    cachedShopProducts(6),
    cachedJobBoard(5),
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
            <h1 className="text-[2.6rem] leading-[1.15] sm:text-6xl lg:text-[4.1rem]">
              {settings.heroTitle}
            </h1>

            <p className="mt-5 max-w-xl text-[17px] leading-9 text-ink-2">{settings.heroSubtitle}</p>
            <p className="sticker mt-3">
              <Icon name="shield" className="size-4 shrink-0 text-clay" />
              {stats.craftsmen > 0
                ? `${stats.craftsmen}+ حرفي وشركة صيانة موثّقين في ${stats.cities} محافظة`
                : "حرفيون وشركات صيانة موثّقون في كل محافظات مصر"}
            </p>

            {/* Smart Voice & Instant Diagnosis Search */}
            <SmartHeroSearch
              specialties={specialties.map((s) => ({ id: s.id, name: s.name, icon: s.icon }))}
              locations={locations.map((l) => ({ id: l.id, governorate: l.governorate }))}
            />

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link href="/requests" className="btn btn-primary px-4 py-2 text-xs">
                <Icon name="megaphone" className="size-3.5" />
                اطلب خدمة واستقبل عروض أسعار
              </Link>
              <Link href="/compare" className="btn btn-outline px-4 py-2 text-xs">
                <Icon name="scale" className="size-3.5" />
                قارن الحرفيين
              </Link>
              <Link href="/emergency" className="btn btn-ghost px-4 py-2 text-xs text-[#9f3e29]">
                <Icon name="zap" className="size-3.5 text-clay" />
                حرفي طوارئ 24 ساعة
              </Link>
            </div>

            {stats.craftsmen > 0 && (
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-ink/10 pt-6">
              {[
                { value: `${stats.craftsmen}+`, label: "حرفي ومؤسسة" },
                { value: `${stats.services}+`, label: "خدمة بأسعار واضحة" },
                { value: stats.rating ? String(stats.rating) : "—", label: "متوسط التقييم" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="stat-num text-3xl">{stat.value}</p>
                  <p className="mt-1 text-xs text-ink-3">{stat.label}</p>
                </div>
              ))}
            </div>
            )}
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

              <div className="absolute -top-4 -right-3 rounded-2xl border border-ink/15 bg-sand px-4 py-2.5 shadow-soft">
                <div className="flex items-center gap-2">
                  <Icon name="shield" className="size-5 text-clay" />
                  <span className="text-sm font-bold">موثّق</span>
                </div>
              </div>

              <div className="absolute -top-2 left-2 hidden rounded-full border border-ink/15 bg-[#fffdf8] px-3 py-2 text-xs font-semibold shadow-soft sm:block">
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
              className="card flex items-start gap-3.5 p-4 transition-transform duration-300 hover:-translate-y-0.5"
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
            <h2 className="mt-3 text-3xl sm:text-4xl">أقرب حرفي متاح… على بعد كيلومترات منك</h2>
            <p className="mt-3 max-w-xl leading-8 text-ink-2">
              بموافقتك الاختيارية نحدد موقعك مرة واحدة، نرتب الحرفيين بالمسافة التقريبية داخل نطاق
              5 إلى 50 كم، ونعرضهم على خريطة تفاعلية — بدون تتبع في الخلفية وبدون نشر عناوين دقيقة.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <LocateButton />
              <Link href="/nearby" className="btn btn-outline">
                <Icon name="compass" className="size-4" />
                صفحة بالقرب منك
              </Link>
              <Link href="/emergency" className="btn btn-ghost">
                حرفي طوارئ
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { href: "/challenge", label: "تحدي أفضل حرفي" },
                { href: "/materials", label: "سوق الخامات" },
                { href: "/help", label: "مركز المساعدة" },
              ].map((l) => (
                <Link key={l.href} href={l.href} className="chip hover:border-clay hover:text-clay">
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
              <div className="dotted rounded-2xl p-8 text-center">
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
                    <span className="text-micro text-sand/70">حرفيون وشركات معتمدة</span>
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

          {top.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-sand/15 bg-sand/5 p-10 text-center">
              <Icon name="sparkles" className="mx-auto size-8 text-clay-2" />
              <p className="mt-3 font-display text-2xl text-sand">الدليل بيتجهّز بأمهر الحرفيين</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-sand/70">
                أول الحرفيين الموثّقين هيظهروا هنا قريباً. لحد ما يوصلوا، اطلب خدمتك واستقبل عروض أسعار.
              </p>
              <Link href="/requests" className="btn btn-clay mt-6">
                <Icon name="megaphone" className="size-4" />
                اطلب خدمة الآن
              </Link>
            </div>
          ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {top.map((craftsman, index) => (
              <Reveal key={craftsman.id} delay={index * 55}>
                <div className="h-full [&>div]:border-sand/15 [&>div]:bg-sand/5 [&>div]:text-sand [&>div_p]:text-sand/85">
                  <CraftsmanCard craftsman={craftsman} rank={index + 1} />
                </div>
              </Reveal>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* ------------------------- SERVICES MARKETPLACE ------------------- */}
      {marketServices.length ? (
        <section className="shell py-16">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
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
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/12 bg-sand-2 py-1 pr-1.5 pl-3 text-micro font-semibold text-ink">
                    <IconBadge
                      name={craftIcon(row.craft)}
                      size="sm"
                      tone="auto"
                      className="size-6 rounded-full"
                    />
                    {row.craft}
                  </span>
                  <span className="rounded-full bg-clay/12 px-2.5 py-1 text-xs font-bold text-clay">
                    {row.service.price.toLocaleString("ar-EG-u-nu-latn")} ج.م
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

      {/* ------------------------ MEMBERS' STORE --------------------------- */}
      {shopProducts.length ? (
        <section className="shell py-16">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <h2 className="text-3xl sm:text-4xl">سوق منتجات الحرفيين</h2>
              <p className="mt-3 max-w-xl leading-8 text-ink-2">
                قطع جاهزة وخامات من ورش حقيقية — بصور صاحب المنتج نفسه وسعر واضح. تعمل إعجاب، تعلّق،
                تحفظ في المفضلة، أو تطلب شراء والبائع يكلمك مباشرة.
              </p>
            </div>
            <Link href="/shop" className="btn btn-outline shrink-0">
              كل المنتجات
              <Icon name="arrowLeft" className="size-4" />
            </Link>
          </Reveal>

          <div className="no-scrollbar -mx-1 mt-8 flex snap-x gap-4 overflow-x-auto px-1 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0 lg:pb-0">
            {shopProducts.slice(0, 6).map(({ product, sellerName, sellerCity }) => (
              <Link
                key={product.id}
                href={`/shop/${product.id}`}
                className="card card-hover group w-[78vw] max-w-[78vw] shrink-0 snap-start overflow-hidden lg:w-auto lg:max-w-none"
              >
                <div className="relative aspect-4/3 overflow-hidden bg-sand-2">
                  {Array.isArray(product.images) && product.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={safeImageUrl(product.images[0])}
                      alt={product.title}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="dotted size-full" />
                  )}
                  <span className="absolute bottom-2 start-2 rounded-full bg-ink/85 px-2.5 py-1 text-micro font-bold text-sand tabular-nums">
                    {product.price > 0
                      ? `${product.price.toLocaleString("ar-EG-u-nu-latn")} ج.م`
                      : "حسب الاتفاق"}
                  </span>
                </div>
                <div className="min-w-0 space-y-1.5 p-4">
                  <h3 className="truncate text-base font-bold">{product.title}</h3>
                  <p className="flex min-w-0 items-center gap-1.5 text-micro text-ink-3">
                    <Icon name="idcard" className="size-3.5 shrink-0 text-clay" />
                    <span className="truncate">{sellerName}</span>
                    {product.city || sellerCity ? (
                      <>
                        <span aria-hidden="true">•</span>
                        <span className="truncate">{product.city || sellerCity}</span>
                      </>
                    ) : null}
                  </p>
                  <p className="flex items-center gap-3 text-micro text-ink-3 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="heart" className="size-3.5 text-olive" />
                      {product.likes}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="chat" className="size-3.5" />
                      {product.commentsCount}
                    </span>
                    {product.category ? (
                      <span className="ms-auto truncate rounded-full bg-sand-2 px-2 py-0.5">{product.category}</span>
                    ) : null}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* --------------------------- WORK BOARD ---------------------------- */}
      {(jobBoard.seeking.length || jobBoard.hiring.length) ? (
        <section className="border-y border-ink/10 bg-sand-2">
          <div className="shell grid gap-10 py-16 lg:grid-cols-2">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl">حرفيون وشباب بيدوروا على شغل</h2>
              <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2">
                متاحين للشغل النهارده — بالحرفة والمحافظة وسنين الخبرة.
              </p>
              <ul className="mt-5 divide-y divide-ink/10 border-t border-ink/10">
                {jobBoard.seeking.map(({ post, author }) => (
                  <li key={post.id} className="flex min-w-0 items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{post.title}</p>
                      <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-micro text-ink-3">
                        <span className="truncate">{author}</span>
                        {post.craft ? (
                          <>
                            <span aria-hidden="true">•</span>
                            <span className="truncate">{post.craft}</span>
                          </>
                        ) : null}
                        {post.city ? (
                          <>
                            <span aria-hidden="true">•</span>
                            <span className="truncate">{post.city}</span>
                          </>
                        ) : null}
                        <span aria-hidden="true">•</span>
                        <span>{timeAgo(post.createdAt)}</span>
                      </p>
                    </div>
                    <Link
                      href={`/jobs?kind=seeking`}
                      className="btn btn-ghost shrink-0 px-3 py-1.5 text-micro"
                    >
                      تواصل
                    </Link>
                  </li>
                ))}
                {!jobBoard.seeking.length ? (
                  <li className="py-4 text-sm text-ink-3">مفيش مسجلين دلوقتي — كن أول من ينشر.</li>
                ) : null}
              </ul>
              <Link href="/jobs" className="btn btn-outline mt-4 px-4 py-2 text-xs">
                كل الباحثين عن عمل
                <Icon name="arrowLeft" className="size-4" />
              </Link>
            </div>

            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl">ورش وشركات محتاجة حرفيين</h2>
              <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2">
                فرص شغل منشورة من أصحاب ورش وشركات صيانة — رد عليهم مباشرة.
              </p>
              <ul className="mt-5 divide-y divide-ink/10 border-t border-ink/10">
                {jobBoard.hiring.map(({ post, author }) => (
                  <li key={post.id} className="flex min-w-0 items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{post.title}</p>
                      <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-micro text-ink-3">
                        <span className="truncate">{author}</span>
                        {post.craft ? (
                          <>
                            <span aria-hidden="true">•</span>
                            <span className="truncate">{post.craft}</span>
                          </>
                        ) : null}
                        {post.city ? (
                          <>
                            <span aria-hidden="true">•</span>
                            <span className="truncate">{post.city}</span>
                          </>
                        ) : null}
                        <span aria-hidden="true">•</span>
                        <span>{timeAgo(post.createdAt)}</span>
                      </p>
                    </div>
                    <Link href="/jobs?kind=hiring" className="btn btn-clay shrink-0 px-3 py-1.5 text-micro">
                      قدّم
                    </Link>
                  </li>
                ))}
                {!jobBoard.hiring.length ? (
                  <li className="py-4 text-sm text-ink-3">مفيش فرص منشورة دلوقتي.</li>
                ) : null}
              </ul>
              <Link href="/jobs" className="btn btn-outline mt-4 px-4 py-2 text-xs">
                لوحة الشغل كاملة
                <Icon name="arrowLeft" className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* ------------------------------ RECENT ----------------------------- */}
      {recent.length ? (
      <section className="border-t border-ink/10 bg-sand-2 py-16">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="mt-3 text-3xl sm:text-4xl">اتعرّف على أحدث الحرفيين في {settings.siteName}</h2>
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
      ) : null}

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
            <h2 className="mt-3 text-3xl sm:text-4xl">كل حرفي عنده بطاقة جاهزة للمشاركة</h2>
            <p className="mt-4 text-[17px] leading-9 text-ink-2">
              شوف بطاقة الحرفي الموثّقة وفيها صورته وتخصصه وتقييمه، أو نزّلها PNG وابعتها لأي حد
              محتاج شغله على واتساب وفيسبوك وتيك توك.
            </p>

            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { icon: "image", title: "صور وفيديو من شغله", text: "معرض أعمال متكامل قبل ما تختار" },
                { icon: "star", title: "تقييمات بعد انتهاء الخدمة", text: "نجوم وتقييمات من عملاء فعليين" },
                { icon: "calendar", title: "مواعيد التوفر", text: "اعرف الأيام والساعات المتاحة" },
                { icon: "pin", title: "محافظة ومنطقة", text: "وصول سريع لأقرب حرفي ليك" },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-sand">
                    <Icon name={item.icon} className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{item.title}</span>
                    <span className="text-sm text-ink-3">{item.text}</span>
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

      {/* ---------------------------- WORK SHOWCASE ------------------------ */}
      {works.length ? (
        <section id="works" className="border-t border-ink/10 bg-sand-2 py-16">
          <div className="shell">
            <Reveal className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 className="mt-3 text-3xl sm:text-4xl">شوف الشغل بعينك قبل ما تختار</h2>
                <p className="mt-3 max-w-xl text-ink-2">
                  صور حقيقية من أعمال الحرفيين على المنصة. اضغط على أي صورة وافتح ملف صاحبها.
                </p>
              </div>
              <Link href="/craftsmen" className="btn btn-outline">
                كل الحرفيين
                <Icon name="arrowLeft" className="size-4" />
              </Link>
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {works.map((w, index) => (
                <Reveal key={w.id} delay={index * 40}>
                  <Link
                    href={`/craftsmen/${w.slug}`}
                    className="group relative block aspect-square overflow-hidden rounded-2xl border border-ink/10 bg-ink"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={w.thumbnailUrl || w.url}
                      alt={w.caption || `من أعمال ${w.name}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-3 text-sand">
                      <span className="block truncate text-sm font-bold">{w.name}</span>
                      <span className="block truncate text-xs text-sand/75">
                        {w.craft} • {w.city}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {reviews.length ? (
        <section id="reviews" className="bg-ink py-16 text-sand">
          <div className="shell">
            <Reveal className="text-center">
              <h2 className="mt-3 text-3xl text-sand sm:text-4xl">تجارب حقيقية بعد انتهاء الخدمة</h2>
            </Reveal>

            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((row, index) => (
                <Reveal key={row.review.id} delay={index * 55}>
                  <figure className="h-full rounded-3xl border border-sand/15 bg-sand/5 p-6">
                    <div className="flex items-center justify-between">
                      <Icon name="quote" className="size-7 text-clay-2" />
                      {row.review.verifiedJob ? (
                        <span className="rounded-full bg-olive/20 px-2.5 py-0.5 text-micro font-bold text-sand">
                          <Icon name="check" className="inline size-3.5" />
                          خدمة مكتملة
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

      {/* ------------------------- MODEL A 24 FEATURES --------------------- */}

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
