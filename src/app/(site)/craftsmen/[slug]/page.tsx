import brand from "@/config/brand.json";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { recordProfileView } from "@/lib/limits";
import { headers } from "next/headers";
import { BeforeAfterSlider, GalleryPhotoCard } from "@/components/before-after-slider";
import { BusinessCard, DEFAULT_CARD_STYLE, type CardStyle } from "@/components/business-card";
import { CardDownload } from "@/components/card-download";
import { CompareToggle } from "@/components/compare-bar";
import { Stars } from "@/components/craftsman-card";
import { FavoriteButton } from "@/components/favorite-button";
import { Icon, IconBadge } from "@/components/icons";
import { LeadForm } from "@/components/lead-form";
import { ReportBox } from "@/components/report-box";
import { ReviewForm } from "@/components/review-form";
import { ShareRow } from "@/components/share-row";
import { JsonLd } from "@/components/json-ld";
import {
  cachedCardDesign,
  cachedCraftsman,
  cachedDirectory,
  cachedGallery,
  cachedReviews,
  cachedServices,
} from "@/lib/cache";
import { getCurrentUser } from "@/lib/auth";
import { achievementsFor } from "@/lib/data";
import { contrastText } from "@/lib/security";
import { defaultCraftAvatar } from "@/lib/design";
import { getSiteUrl } from "@/lib/site-url";
import { formatDate, phoneLink, whatsappLink } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

function extractYoutubeEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const craftsman = await cachedCraftsman(slug);
  // Throwing here (metadata resolves before the HTML shell is flushed) is what makes an
  // unknown/inactive slug return a real HTTP 404 instead of a soft-404 served as 200.
  if (!craftsman) notFound();
  const origin = await getSiteUrl();
  const url = `${origin}/craftsmen/${encodeURIComponent(craftsman.slug)}`;
  const title = `${craftsman.name} — ${craftsman.craft} في ${craftsman.city}`;
  const description = craftsman.bio || `اكتشف خدمات وأعمال ${craftsman.name} وتواصل معاه على حِرفتي.`;
  const image = {url: `${origin}/api/og/${encodeURIComponent(craftsman.slug)}?v=${brand.version}`, width:1200, height:630, type:"image/png", alt:`${title} | حِرفتي`};
  return {title, description, alternates:{canonical:url}, openGraph:{title,description,url,siteName:"حِرفتي",type:"profile",locale:"ar_EG",images:[image]},twitter:{card:"summary_large_image",title,description,images:[image]}};
}

export default async function CraftsmanPage({ params }: { params: Params }) {
  const { slug } = await params;
  const craftsman = await cachedCraftsman(slug);
  if (!craftsman) notFound();
  const viewer = await getCurrentUser();
  // Subscription tier (free / paid / plan name) is private: only the account owner sees it.
  const isOwnerView = Boolean(viewer && craftsman.userId && viewer.id === craftsman.userId);

  const [services, gallery, reviews, design, sameCraft, siteUrl] = await Promise.all([
    cachedServices(craftsman.id),
    cachedGallery(craftsman.id),
    cachedReviews(craftsman.id),
    cachedCardDesign(craftsman.id),
    cachedDirectory({ craft: craftsman.craft, limit: 4, sort: "top" }),
    getSiteUrl(),
  ]);
  const others = sameCraft.filter((c) => c.id !== craftsman.id).slice(0, 3);

  // Views: one per visitor per day, recorded without blocking the render.
  // Automated refreshes and the craftsman's own visits never inflate the number.
  if (viewer?.id !== craftsman.userId) {
    void recordProfileView(craftsman.id, [
      viewer?.id ?? "anon",
      (await headers()).get("user-agent")?.slice(0, 120) ?? "",
    ]);
  }

  const cardStyle: CardStyle = design
    ? {
        template: design.template,
        bgStart: design.bgStart,
        bgEnd: design.bgEnd,
        accent: design.accent,
        textColor: design.textColor,
        font: design.font,
        icon: design.icon,
        pattern: design.pattern,
        tagline: design.tagline,
        showPhone: design.showPhone,
        showLocation: design.showLocation,
        showRating: design.showRating,
      }
    : DEFAULT_CARD_STYLE;

  const cardData = {
    name: craftsman.name,
    craft: craftsman.craft,
    city: craftsman.city,
    area: craftsman.area,
    phone: craftsman.phone,
    bio: craftsman.bio,
    avatarUrl: craftsman.avatarUrl,
    ratingTenths: craftsman.ratingTenths,
    reviewsCount: craftsman.reviewsCount,
    jobsDone: craftsman.jobsDone,
    slug: craftsman.slug,
    planName: isOwnerView ? craftsman.planName : undefined,
    planBadge: isOwnerView ? craftsman.planBadge : undefined,
  };

  const profileUrl = `${siteUrl}/craftsmen/${craftsman.slug}`;

  const badges = [
    craftsman.verified && { icon: "shield", label: "حرفي موثّق", hint: "تم التحقق من الهوية والورشة" },
    craftsman.accountType === "company" && {
      icon: "building",
      label: "مؤسسة صيانة معتمدة",
      hint: "حساب شركة متعددة الفنيين",
    },
    craftsman.ratingTenths >= 45 && {
      icon: "crown",
      label: "الأعلى تقييماً",
      hint: "من أعلى الحرفيين تقييماً",
    },
    craftsman.responseMinutes <= 30 && {
      icon: "zap",
      label: "رد سريع",
      hint: "بيرد على العملاء بسرعة",
    },
    craftsman.jobsDone >= 100 && {
      icon: "medal",
      label: "محترف معتمد",
      hint: "أكثر من 100 شغل مكتمل",
    },
  ].filter(Boolean) as Array<{ icon: string; label: string; hint: string }>;

  const photos = gallery.filter((g) => g.mediaType !== "video");
  const videos = gallery.filter((g) => g.mediaType === "video");
  const stories = [...gallery]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);
  const achievements = achievementsFor(craftsman);
  const avail = craftsman.availability;
  const siteBase = siteUrl;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: craftsman.name,
          description: craftsman.bio,
          image: `${siteBase}/api/og/${encodeURIComponent(craftsman.slug)}`,
          url: `${siteBase}/craftsmen/${craftsman.slug}`,
          telephone: craftsman.phone,
          address: {
            "@type": "PostalAddress",
            addressLocality: craftsman.city,
            addressRegion: craftsman.city,
            addressCountry: "EG",
          },
          areaServed: craftsman.serviceCities?.length ? craftsman.serviceCities : [craftsman.city],
          aggregateRating:
            craftsman.reviewsCount > 0
              ? {
                  "@type": "AggregateRating",
                  ratingValue: (craftsman.ratingTenths / 10).toFixed(1),
                  reviewCount: craftsman.reviewsCount,
                }
              : undefined,
        }}
      />
      <div className="border-b border-ink/10 bg-ink">
        <div className="shell flex items-center gap-2 py-3 text-xs text-sand/60">
          <Link href="/" className="hover:text-sand">
            الرئيسية
          </Link>
          <Icon name="arrowLeft" className="size-3" />
          <Link href="/craftsmen" className="hover:text-sand">
            الحرفيون
          </Link>
          <Icon name="arrowLeft" className="size-3" />
          <span className="text-sand">{craftsman.name}</span>
        </div>
      </div>

      <section className="relative">
        <div className="relative h-56 overflow-hidden sm:h-72">
          {craftsman.coverVideoUrl && craftsman.planCoverVideo ? (
            /* Ambient background, not a player: muted, looping, autoplaying, no controls,
               no captions track, hidden from assistive tech, and the cover image is the poster. */
            <video
              src={craftsman.coverVideoUrl}
              poster={craftsman.coverUrl || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-hidden="true"
              tabIndex={-1}
              className="h-full w-full object-cover opacity-60"
            />
          ) : craftsman.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={craftsman.coverUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-60"
            />
          ) : (
            <div className="dotted h-full w-full bg-sand-2" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/30" />
        </div>

        <div className="shell relative pb-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              <div className="relative z-10 -mt-16 size-32 overflow-hidden rounded-3xl border-4 border-sand bg-sand shadow-pop sm:-mt-20">
                {true ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={craftsman.avatarUrl || defaultCraftAvatar(craftsman.craft)}
                    alt={craftsman.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>

              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl sm:text-4xl">{craftsman.name}</h1>
                  {craftsman.verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-micro font-semibold text-sand">
                      <Icon name="shield" className="size-3.5 text-clay-2" />
                      موثّق
                    </span>
                  ) : null}
                  {isOwnerView ? (
                    <span
                      className="rounded-full px-2.5 py-1 text-micro font-bold"
                      title="الباقة تظهر لك أنت فقط — الزوار لا يرونها"
                      style={{
                        background: craftsman.planAccent,
                        color: contrastText(craftsman.planAccent),
                      }}
                    >
                      {craftsman.planBadge || craftsman.planName} · يظهر لك فقط
                    </span>
                  ) : null}
                </div>

                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
                  <span className="flex items-center gap-1.5">
                    <Icon name="tools" className="size-4 text-clay" />
                    {craftsman.craft}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Icon name="pin" className="size-4 text-clay" />
                    {craftsman.city}
                    {craftsman.area ? ` — ${craftsman.area}` : ""}
                  </span>
                  <Stars tenths={craftsman.ratingTenths} />
                  <span className="text-ink-3">({craftsman.reviewsCount} تقييم)</span>
                </p>
                {craftsman.placeDetails ? (
                  <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-sand-2 px-3 py-2 text-xs leading-6 text-ink-2">
                    <Icon name="compass" className="mt-0.5 size-3.5 shrink-0 text-clay" />
                    <span>
                      <strong className="font-semibold">وصف المكان:</strong> {craftsman.placeDetails}
                    </span>
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a href={phoneLink(craftsman.phone)} className="btn btn-clay">
                <Icon name="phone" className="size-4" />
                اتصل دلوقتي
              </a>
              <a
                href={whatsappLink(
                  craftsman.whatsapp || craftsman.phone,
                  `أهلاً ${craftsman.name}، شفت ملفك على حِرفتي`,
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
              >
                <Icon name="whatsapp" className="size-4" />
                واتساب
              </a>
              <FavoriteButton craftsmanId={craftsman.id} />
              <CompareToggle slug={craftsman.slug} name={craftsman.name} className="px-3 py-2.5 text-xs" />
            </div>
          </div>

          {badges.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {badges.map((badge) => (
                <span key={badge.label} className="chip" title={badge.hint}>
                  <Icon name={badge.icon} className="size-4 text-clay" />
                  {badge.label}
                </span>
              ))}
              {craftsman.showOnMap && craftsman.locationConsent ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${craftsman.lat},${craftsman.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="chip hover:border-clay"
                  title="موقع تقريبي فقط"
                >
                  <Icon name="pin" className="size-4 text-clay" />
                  الموقع التقريبي على الخريطة
                </a>
              ) : null}
            </div>
          ) : null}

          {achievements.length ? (
            <div className="card mt-6 p-5">
              <h2 className="flex items-center gap-2 text-lg">
                <Icon name="medal" className="size-5 text-gold" />
                حائط الإنجازات
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {achievements.map((a) => (
                  <span key={a.label} className="chip border-gold/40 bg-gold/10" title={a.hint}>
                    <Icon name={a.icon} className="size-4 text-clay" />
                    {a.label}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="profile-columns shell grid min-w-0 grid-cols-[minmax(0,1fr)] gap-10 pb-16 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-10">
          {/* About + Stats + Availability */}
          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl">عن صاحب الحرفة</h2>
            <p className="mt-4 leading-9 text-ink-2">{craftsman.description || craftsman.bio}</p>

            <dl className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { icon: "briefcase", tone: "clay" as const, label: "أعمال مكتملة", value: `${craftsman.jobsDone}` },
                { icon: "clock", tone: "teal" as const, label: "سنين الخبرة", value: `${craftsman.yearsExperience} سنة` },
                {
                  icon: "zap",
                  tone: "gold" as const,
                  label: "وقت الرد",
                  value: craftsman.responseMinutes <= 30 ? "أقل من نص ساعة" : "خلال ساعة",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3.5 rounded-2xl border border-ink/8 bg-sand-2 p-4">
                  <IconBadge name={item.icon} tone={item.tone} size="md" />
                  <div>
                    <dt className="text-xs text-ink-3">{item.label}</dt>
                    <dd className="font-display text-xl font-bold">{item.value}</dd>
                  </div>
                </div>
              ))}
            </dl>

            {/* Multi-level Trust & Verification Matrix */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: "idcard",
                  title: "الهوية الشخصية",
                  sub: craftsman.verified ? "تم التحقق من الرقم القومي" : "قيد المراجعة",
                  done: craftsman.verified,
                },
                {
                  icon: "building",
                  title: craftsman.accountType === "company" ? "سجل ومقر الشركة" : "مقر الورشة والشغل",
                  sub: craftsman.verified ? "تمت مراجعة صور الأعمال" : "مراجعة أولية",
                  done: craftsman.verified,
                },
                {
                  icon: "shield",
                  title: "ضمان الخدمة",
                  sub: services.some((s) => s.warrantyMonths > 0)
                    ? "يقدم ضمان مكتوب على الشغل"
                    : "متابعة بعد التسليم",
                  done: true,
                },
                {
                  icon: "phone",
                  title: "رقم تليفون مفعّل",
                  sub: "تواصل مباشر واتساب ومكالمات",
                  done: Boolean(craftsman.phone),
                },
              ].map((trust) => (
                <div
                  key={trust.title}
                  className="flex items-start gap-2.5 rounded-2xl border border-ink/10 bg-[#fffdf8] p-3"
                >
                  <span
                    className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${
                      trust.done ? "bg-olive/15 text-olive" : "bg-gold/15 text-[#9a6715]"
                    }`}
                  >
                    <Icon name={trust.done ? "check" : trust.icon} className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink">{trust.title}</p>
                    <p className="mt-0.5 text-micro leading-5 text-ink-3">{trust.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {avail ? (
              <div className="mt-6 rounded-2xl border border-ink/10 bg-sand-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold">
                    <Icon name="calendar" className="size-4 text-clay" />
                    مواعيد العمل والتوفر
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`chip text-micro ${
                        avail.availableNow ? "border-olive/40 text-olive" : "border-clay/40 text-clay"
                      }`}
                    >
                      {avail.availableNow ? "متاح لاستقبال الطلبات اليوم" : "مشغول حالياً"}
                    </span>
                    {avail.emergency24h ? (
                      <span className="chip border-clay/40 bg-clay/10 text-micro text-clay">
                        طوارئ 24 ساعة
                      </span>
                    ) : null}
                  </div>
                </div>
                <p className="mt-2 text-sm text-ink-2">
                  الأيام: {avail.days.join("، ")} • من <span dir="ltr">{avail.from}</span> إلى{" "}
                  <span dir="ltr">{avail.to}</span>
                </p>
                {avail.note ? <p className="mt-1 text-xs text-ink-3">{avail.note}</p> : null}
              </div>
            ) : null}
          </div>

          {/* Services */}
          <div>
            <h2 className="text-2xl">الخدمات والأسعار</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {services.map((service) => (
                <div key={service.id} className="card card-hover p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg">{service.title}</h3>
                    <span className="shrink-0 rounded-full bg-clay/10 px-3 py-1 text-sm font-bold text-clay">
                      {service.discountPercent > 0 ? (
                        <>
                          <s className="me-1 opacity-60">{service.price.toLocaleString("ar-EG-u-nu-latn")}</s>
                          {Math.round(service.price * (1 - service.discountPercent / 100)).toLocaleString("ar-EG-u-nu-latn")} ج.م
                        </>
                      ) : (
                        <>{service.price.toLocaleString("ar-EG-u-nu-latn")} ج.م</>
                      )}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {service.discountPercent > 0 ? (
                      <span className="chip border-clay/40 bg-clay/10 text-micro text-clay">
                        <Icon name="tag" className="size-3" /> خصم {service.discountPercent}%
                      </span>
                    ) : null}
                    {service.warrantyMonths > 0 ? (
                      <span className="chip border-olive/40 bg-olive/10 text-micro text-olive">
                        <Icon name="shield" className="size-3" /> ضمان {service.warrantyMonths} شهر
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-7 text-ink-2">{service.description}</p>
                  <p className="mt-3 flex items-center gap-2 text-xs text-ink-3">
                    <Icon name="clock" className="size-3.5" />
                    {service.duration || "المدة بتحدد بعد المعاينة"} • {service.unit}
                  </p>
                </div>
              ))}
              {!services.length ? (
                <p className="text-ink-3">الحرفي لسه بيضيف خدماته، كلّمه على الواتساب.</p>
              ) : null}
            </div>
          </div>

          {/* Gallery: Photos & Videos */}
          {photos.length || videos.length ? (
            <div className="space-y-6">
              {photos.length ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-2xl">معرض الصور — قبل وبعد</h2>
                    <span className="text-xs text-ink-3">
                      اسحب المؤشر على صور (قبل/بعد) للمقارنة أو اضغط لتكبير الصورة
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {photos.map((item, idx) => {
                      const fallbackBefore =
                        !item.beforeUrl && idx === 0 && photos.length > 1 ? photos[1].url : "";
                      const effectiveBefore = item.beforeUrl || fallbackBefore;
                      return effectiveBefore ? (
                        <BeforeAfterSlider
                          key={item.id}
                          beforeUrl={effectiveBefore}
                          afterUrl={item.url}
                          caption={item.caption || "اسحب لمقارنة قبل وبعد التشطيب"}
                        />
                      ) : (
                        <GalleryPhotoCard
                          key={item.id}
                          url={item.url}
                          caption={item.caption}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {stories.length > 1 ? (
                <div>
                  <h2 className="text-2xl">قصص من الورشة</h2>
                  <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                    {stories.map((s) => (
                      <div key={`story-${s.id}`} className="w-36 shrink-0">
                        <div className="aspect-[3/4] overflow-hidden rounded-2xl border-2 border-ink/10 bg-ink">
                          {s.mediaType === "video" ? (
                            <div className="grid h-full place-items-center text-sand">
                              <Icon name="video" className="size-8 text-clay-2" />
                            </div>
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={s.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                          )}
                        </div>
                        <p className="mt-1 truncate text-micro text-ink-3">{s.caption || "من يوميات الشغل"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {videos.length ? (
                <div>
                  <h2 className="text-2xl">فيديوهات من الموقع</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {videos.map((vid) => {
                      const yt = extractYoutubeEmbed(vid.url);
                      return (
                        <div key={vid.id} className="card overflow-hidden p-3">
                          {yt ? (
                            <iframe
                              src={yt}
                              title={vid.caption || "فيديو من شغل الحرفي"}
                              className="aspect-video w-full rounded-xl"
                              allowFullScreen
                            />
                          ) : (
                            <video
                              src={vid.url}
                              controls
                              preload="metadata"
                              className="aspect-video w-full rounded-xl bg-ink"
                            />
                          )}
                          {vid.caption ? (
                            <p className="mt-2 text-xs font-semibold text-ink-2">{vid.caption}</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Reviews */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl">آراء وتقييمات العملاء</h2>
              <span className="text-sm text-ink-3">{reviews.length} تقييم</span>
            </div>

            <div className="mt-5 space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="card p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-full bg-clay/12 font-display font-bold text-clay">
                        {review.authorName.slice(0, 1)}
                      </span>
                      <div>
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {review.authorName}
                          {review.verifiedJob ? (
                            <span className="chip border-olive/40 bg-olive/10 text-micro text-olive">
                              <Icon name="check" className="inline size-3.5" />
                              تجربة مكتملة موثّقة
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-ink-3">{formatDate(review.createdAt)}</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      {Array.from({ length: review.rating }).map((_, i) => (
                        <Icon key={i} name="star" className="size-4 text-gold" filled />
                      ))}
                    </span>
                  </div>
                  <p className="mt-4 leading-8 text-ink-2">{review.comment}</p>
                  {review.reply ? (
                    <p className="mt-4 rounded-xl bg-sand-2 p-4 text-sm leading-7 text-ink-2">
                      <span className="font-semibold">رد {craftsman.name}: </span>
                      {review.reply}
                    </p>
                  ) : null}
                </div>
              ))}
              {!reviews.length ? (
                <p className="text-ink-3">لسه مفيش تقييمات — كن أول اللي يكتب رأيه.</p>
              ) : null}
            </div>

            <div id="reviews" className="card mt-6 p-6">
              <h3 className="text-xl">اشتغلت مع {craftsman.name}؟ أضف تقييمك</h3>
              <div className="mt-4">
                {viewer ? (viewer.id===craftsman.userId ? <p className="text-sm text-ink-3">ده ملفك الشخصي. التقييم متاح للعملاء فقط.</p> : <ReviewForm craftsmanId={craftsman.id} authorName={viewer.name}/>) : <div className="space-y-3"><p className="text-sm text-ink-3">سجّل الدخول عشان تضيف تقييم باسم حسابك.</p><Link className="btn btn-clay" href={`/login?next=${encodeURIComponent(`/craftsmen/${craftsman.slug}#reviews`)}`}>تسجيل الدخول للتقييم</Link></div>}
              </div>
            </div>

            <div className="mt-4">
              <ReportBox
                targetType="craftsman"
                targetId={craftsman.id}
                craftsmanId={craftsman.id}
                label="إبلاغ عن حساب وهمي أو مخالفة"
              />
            </div>
          </div>
        </div>

        <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div id="lead-form" className="card scroll-mt-24 p-6">
            <h2 className="text-xl">اطلب الخدمة مباشرة</h2>
            <p className="mt-1 text-sm text-ink-3">
              اوصف المشكلة وأرفق صورها وهيتواصل معاك {craftsman.name} على طول.
            </p>
            <div className="mt-5">
              {viewer ? (
                <LeadForm
                  craftsmanId={craftsman.id}
                  services={services.map((s) => ({ id: s.id, title: s.title, price: s.price }))}
                />
              ) : (
                <div className="rounded-2xl bg-sand-2 p-5 text-center">
                  <p className="font-semibold">سجّل الدخول عشان تبعت طلب لـ {craftsman.name}</p>
                  <p className="mt-1 text-sm leading-7 text-ink-3">
                    الطلبات والتقييمات من حسابات مسجّلة بس — ده بيحمي الحرفيين من الطلبات الوهمية.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Link href={`/login?next=${encodeURIComponent(`/craftsmen/${craftsman.slug}`)}`} className="btn btn-clay">
                      تسجيل الدخول
                    </Link>
                    <Link href="/register" className="btn btn-outline">
                      حساب جديد مجاناً
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl">بطاقة الحرفي</h2>
              <span className="chip text-micro">PNG</span>
            </div>
            <p className="mt-1 text-sm text-ink-3">
              نزّل البطاقة وشاركها على واتساب وفيسبوك وتيك توك.
            </p>
            <div className="mt-5">
              <BusinessCard data={cardData} style={cardStyle} />
            </div>
            <div className="mt-4">
              <CardDownload data={cardData} style={cardStyle} className="w-full" />
            </div>
            <div className="mt-4 border-t border-ink/10 pt-4">
              <p className="mb-2 text-xs font-semibold text-ink-3">شارك الملف الشخصي</p>
              <ShareRow
                url={profileUrl}
                title={`${craftsman.name} — ${craftsman.craft}`}
                text={`${craftsman.name}، ${craftsman.craft} في ${craftsman.city}. شوف ملفه على حِرفتي`}
                phone={craftsman.phone}
              />
            </div>
          </div>

          <div className="card bg-ink p-6 text-sand">
            <h2 className="text-xl">حرفيون في نفس التخصص</h2>
            <p className="mt-2 text-sm leading-7 text-sand/70">
              قارن أو شوف اختيارات تانية في {craftsman.craft}:
            </p>
            <ul className="mt-4 space-y-2">
              {(others.length ? others : sameCraft.slice(0, 3)).map((other) => (
                <li key={other.id}>
                  <Link
                    href={`/craftsmen/${other.slug}`}
                    className="flex items-center justify-between rounded-xl border border-sand/15 bg-sand/5 px-3 py-2.5 text-sm transition-colors hover:border-clay-2"
                  >
                    <span className="font-semibold">{other.name}</span>
                    <span className="flex items-center gap-1 text-xs text-sand/60">
                      <Icon name="star" className="size-3.5 text-gold" filled />
                      {(other.ratingTenths / 10).toFixed(1)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={`/craftsmen?craft=${encodeURIComponent(craftsman.craft)}`}
              className="btn btn-clay mt-5 w-full"
            >
              كل حرفيي {craftsman.craft}
            </Link>
          </div>
        </aside>
      </section>

      {/* Sticky Mobile Action Bar */}
      <div className="mobile-profile-actions fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-sand/95 px-4 py-3 shadow-pop backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <a href={phoneLink(craftsman.phone)} className="btn btn-clay flex-1 py-2.5 text-xs">
            <Icon name="phone" className="size-4" />
            اتصال مباشر
          </a>
          <a
            href={whatsappLink(
              craftsman.whatsapp || craftsman.phone,
              `أهلاً ${craftsman.name}، شفت ملفك على منصة حِرفتي وعايز أستفسر عن خدمة ${craftsman.craft}.`,
            )}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline flex-1 border-olive/40 bg-olive/10 py-2.5 text-xs text-olive"
          >
            <Icon name="whatsapp" className="size-4" />
            واتساب
          </a>
          <a href="#lead-form" className="btn btn-primary flex-1 py-2.5 text-xs">
            <Icon name="send" className="size-4" />
            اطلب معاينة
          </a>
        </div>
      </div>
    </>
  );
}
