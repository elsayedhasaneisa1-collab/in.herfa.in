import Link from "next/link";
import { redirect } from "next/navigation";
import {
  addServiceAction,
  addStaffAction,
  adminCraftsmanAction,
  adminReportAction,
  adminRequestAction,
  adminUserAction,
  changeSubscriptionAction,
  createAdAction,
  createPlanAction,
  createSpecialtyAction,
  deleteAdAction,
  deleteGalleryItemAction,
  deleteLocationAction,
  deletePlanAction,
  deleteReviewAction,
  deleteServiceAction,
  deleteSpecialtyAction,
  moderateReviewAction,
  purgeAttachmentsNowAction,
  removeStaffAction,
  replyReviewAction,
  reviewVerificationAction,
  submitQuoteAction,
  submitVerificationAction,
  toggleAdAction,
  togglePlanAction,
  toggleSpecialtyAction,
  updateLeadAction,
  updatePlanAction,
  updateProfileAction,
  updateSettingsAction,
  updateStaffAction,
  upsertLocationAction,
} from "@/app/actions/dashboard";
import { hideSuspiciousReviewsAction, updateServiceMetaAction } from "@/app/actions/features";
import { AutoSubmitSelect } from "@/components/auto-submit";
import { DEFAULT_CARD_STYLE, type CardStyle } from "@/components/business-card";
import { CalendarGrid } from "@/components/calendar-grid";
import { CardDesigner } from "@/components/card-designer";
import { EgyptMap } from "@/components/egypt-map";
import { GalleryAddForm } from "@/components/gallery-form";
import { Icon } from "@/components/icons";
import { LocationSettings } from "@/components/location-settings";
import { contrastText } from "@/lib/security";
import { getCurrentUser } from "@/lib/auth";
import {
  getAdminAds,
  getAdminAnalytics,
  getAdminCraftsmen,
  getAdminReports,
  getAdminRequests,
  getAdminUsers,
  getAdminVerifications,
  getCardDesign,
  getCraftsmanBookings,
  getCraftsmanByUserId,
  getCraftsmanGallery,
  getCraftsmanQuotes,
  getCraftsmanReviews,
  getCraftsmanServices,
  getCraftsmanVerification,
  getLeads,
  getLocations,
  getOpenMarketplaceRequests,
  getPendingReviews,
  getPlans,
  getSpecialties,
  getStaff,
} from "@/lib/data";
import { AD_PLACEMENTS, PLAN_CATEGORIES, REQUEST_STATUS_MAP, WEEK_DAYS } from "@/lib/design";
import {
  DELEGABLE_WORKSPACE_KEYS,
  OWNER_ONLY_KEYS,
  PERMISSION_GROUPS,
  ROLES,
  normalizeRole,
  type PermissionKey,
} from "@/lib/permissions";
import { canAccess, workspaceUserIdFor } from "@/lib/guard";
import { AdminsSection } from "@/components/dashboard/admins-section";
import { PaymentMethodsSection } from "@/components/dashboard/payment-methods-section";
import { PaymentsSection } from "@/components/dashboard/payments-section";
import { SecuritySection } from "@/components/dashboard/security-section";
import { getSettings } from "@/lib/settings";
import { formatDate, timeAgo } from "@/lib/utils";

const TEAM_ROLES = ROLES.filter((role) => ["editor", "sales", "viewer"].includes(role.key));
const CRAFTSMAN_STATUS_LABELS: Record<string, string> = {
  pending: "بانتظار التفعيل",
  rejected: "مرفوض",
  suspended: "موقوف",
  banned: "محظور",
};

export default async function DashboardSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { section } = await params;
  const sp = await searchParams;

  const SECTION_PERMISSION: Record<string, PermissionKey | undefined> = {
    profile: "profile.edit",
    calendar: "profile.edit",
    analytics: "analytics.view",
    market: "quotes.manage",
    card: "card.edit",
    leads: "leads.view",
    reviews: "reviews.reply",
    team: "team.view",
    subscription: "subscription.manage",
    plans: "plans.manage",
    craftsmen: "craftsmen.manage",
    users: "users.manage",
    verifications: "verifications.manage",
    requests: "requests.manage",
    taxonomy: "taxonomy.manage",
    ads: "ads.manage",
    reports: "reports.manage",
    settings: "settings.manage",
    payments: "payments.manage",
    "payment-methods": "payment_methods.manage",
    security: "security.view",
    admins: "admins.manage",
  };
  const requiredPermission = SECTION_PERMISSION[section];
  const allowed = await canAccess(requiredPermission);
  if (!allowed.allowed) redirect(requiredPermission ? "/dashboard?denied=1" : "/dashboard");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (normalizeRole(user.role) === "customer") redirect("/account");

  switch (section) {
    case "profile":
      return <ProfileSection />;
    case "calendar":
      return <CalendarSection />;
    case "analytics":
      return <AnalyticsSection />;
    case "market":
      return <MarketSection />;
    case "card":
      return <CardSection />;
    case "leads":
      return <LeadsSection />;
    case "reviews":
      return <ReviewsSection />;
    case "team":
      return <TeamSection />;
    case "subscription":
      return <SubscriptionSection />;
    case "plans":
      return <PlansSection />;
    case "craftsmen":
      return <CraftsmenSection />;
    case "users":
      return <UsersSection />;
    case "verifications":
      return <VerificationsSection />;
    case "requests":
      return <AdminRequestsSection />;
    case "taxonomy":
      return <TaxonomySection />;
    case "ads":
      return <AdsSection />;
    case "reports":
      return <ReportsSection />;
    case "settings":
      return <SettingsSection />;
    case "payments":
      return (
        <PaymentsSection
          status={typeof sp.status === "string" ? sp.status : "pending"}
          page={Number(typeof sp.page === "string" ? sp.page : 1) || 1}
        />
      );
    case "payment-methods":
      return <PaymentMethodsSection />;
    case "security":
      return <SecuritySection />;
    case "admins":
      return <AdminsSection />;
    default:
      redirect("/dashboard");
  }
}

async function requireCraftsman() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const craftsman = await getCraftsmanByUserId(await workspaceUserIdFor(user.id));
  if (!craftsman) return null;
  return { user, craftsman };
}

function Missing() {
  return (
    <div className="card p-10 text-center">
      <Icon name="idcard" className="mx-auto size-10 text-ink/25" />
      <h1 className="mt-4 text-2xl">مفيش ملف حرفي على الحساب ده</h1>
      <p className="mt-2 text-ink-2">سجّل كحرفي من صفحة التسجيل وكمّل بياناتك.</p>
      <Link href="/join" className="btn btn-clay mt-6">
        سجّل كحرفي
      </Link>
    </div>
  );
}

/* ------------------------------ profile + availability + gallery + verification ------------------------------ */

async function ProfileSection() {
  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const { craftsman } = context;

  const [services, galleryItems, verifications, specialties, locations] = await Promise.all([
    getCraftsmanServices(craftsman.id),
    getCraftsmanGallery(craftsman.id),
    getCraftsmanVerification(craftsman.id),
    getSpecialties(true),
    getLocations(true),
  ]);

  const avail = craftsman.availability;
  const latestVerif = verifications[0] ?? null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">ملفي والتوفر والمعرض</h1>
        <p className="mt-2 text-ink-2">حدّث بياناتك، مواعيد تواجدك، خدماتك، ومعرض الصور والفيديو.</p>
      </div>

      {/* Main Profile + Availability Form */}
      <form action={updateProfileAction} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="p-name">
              الاسم / اسم الشركة
            </label>
            <input id="p-name" name="name" defaultValue={craftsman.name} className="input" required />
          </div>
          <div>
            <label className="label" htmlFor="p-type">
              نوع الحساب
            </label>
            <select id="p-type" name="accountType" defaultValue={craftsman.accountType} className="input">
              <option value="individual">حرفي مستقل</option>
              <option value="company">شركة / مؤسسة صيانة</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-craft">
              التخصص
            </label>
            <select id="p-craft" name="craft" defaultValue={craftsman.craft} className="input" required>
              {specialties.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-city">
              المحافظة
            </label>
            <select id="p-city" name="city" defaultValue={craftsman.city} className="input" required>
              {locations.map((l) => (
                <option key={l.id} value={l.governorate}>
                  {l.governorate}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-area">
              المنطقة
            </label>
            <input id="p-area" name="area" defaultValue={craftsman.area} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="p-phone">
              الهاتف
            </label>
            <input id="p-phone" name="phone" defaultValue={craftsman.phone} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="p-whatsapp">
              واتساب
            </label>
            <input
              id="p-whatsapp"
              name="whatsapp"
              defaultValue={craftsman.whatsapp}
              className="input"
              dir="ltr"
            />
          </div>
          <div>
            <label className="label" htmlFor="p-years">
              سنين الخبرة
            </label>
            <input
              id="p-years"
              name="yearsExperience"
              type="number"
              min={0}
              defaultValue={craftsman.yearsExperience}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="p-price">
              السعر يبدأ من (ج.م)
            </label>
            <input
              id="p-price"
              name="priceFrom"
              type="number"
              min={0}
              defaultValue={craftsman.priceFrom}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="p-avatar">
              رابط الصورة الشخصية
            </label>
            <input id="p-avatar" name="avatarUrl" defaultValue={craftsman.avatarUrl} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="p-cover">
              رابط صورة الغلاف
            </label>
            <input id="p-cover" name="coverUrl" defaultValue={craftsman.coverUrl} className="input" dir="ltr" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="p-bio">
            سطر واحد يوصفك
          </label>
          <input id="p-bio" name="bio" defaultValue={craftsman.bio} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="p-description">
            وصف تفصيلي
          </label>
          <textarea
            id="p-description"
            name="description"
            defaultValue={craftsman.description}
            className="input min-h-28 resize-y"
          />
        </div>

        {/* Availability Block */}
        <div className="space-y-3 rounded-2xl border border-ink/10 bg-sand-2 p-4">
          <p className="flex items-center gap-2 font-semibold">
            <Icon name="calendar" className="size-4 text-clay" />
            مواعيد العمل والتوفر
          </p>
          <div className="flex flex-wrap gap-3">
            {WEEK_DAYS.map((day) => (
              <label key={day} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  name="availDays"
                  value={day}
                  defaultChecked={avail?.days?.includes(day) ?? true}
                  className="size-4 accent-clay"
                />
                {day}
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">من الساعة</label>
              <input name="availFrom" type="time" defaultValue={avail?.from ?? "09:00"} className="input" />
            </div>
            <div>
              <label className="label">إلى الساعة</label>
              <input name="availTo" type="time" defaultValue={avail?.to ?? "21:00"} className="input" />
            </div>
            <div>
              <label className="label">ملاحظة</label>
              <input
                name="availNote"
                defaultValue={avail?.note ?? ""}
                placeholder="مثال: المعاينة مجاناً داخل القاهرة"
                className="input"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="availableNow"
                defaultChecked={avail?.availableNow ?? true}
                className="size-4 accent-clay"
              />
              متاح لاستقبال طلبات جديدة الآن
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="emergency24h"
                defaultChecked={avail?.emergency24h ?? false}
                className="size-4 accent-clay"
              />
              متاح لخدمة الطوارئ 24 ساعة
            </label>
          </div>
        </div>

        <input type="hidden" name="slug" value={craftsman.slug} />

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary">
            <Icon name="check" className="size-4" strokeWidth={2.4} />
            حفظ التعديلات
          </button>
          <Link href={`/craftsmen/${craftsman.slug}`} className="btn btn-outline">
            معاينة الصفحة
          </Link>
        </div>
      </form>

      <LocationSettings
        initial={{
          lat: craftsman.lat,
          lng: craftsman.lng,
          consent: craftsman.locationConsent,
          showOnMap: craftsman.showOnMap,
          radius: craftsman.serviceRadiusKm,
          cities: craftsman.serviceCities ?? [],
          areas: craftsman.serviceAreas ?? [],
        }}
        governorates={locations.map((l) => ({ governorate: l.governorate, lat: l.lat, lng: l.lng }))}
      />

      {/* Verification Request */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-clay/10 text-clay">
              <Icon name="shield" className="size-6" />
            </span>
            <div>
              <h2 className="text-xl">توثيق الحساب (شارة الحرفي الموثّق)</h2>
              <p className="text-xs text-ink-3">الحسابات الموثّقة بتاخد ثقة أعلى وظهور أفضل</p>
            </div>
          </div>
          {craftsman.verified ? (
            <span className="chip border-olive/40 bg-olive/10 text-olive">موثّق ✓</span>
          ) : latestVerif?.status === "pending" ? (
            <span className="chip border-gold/40 bg-gold/15">طلبك قيد المراجعة</span>
          ) : null}
        </div>

        {!craftsman.verified && latestVerif?.status !== "pending" ? (
          <form action={submitVerificationAction} className="mt-5 grid gap-3 sm:grid-cols-2">
            {latestVerif?.status === "rejected" && latestVerif.adminNote ? (
              <p className="rounded-xl bg-clay/10 p-3 text-xs text-clay sm:col-span-2">
                ملاحظة الإدارة على الطلب السابق: {latestVerif.adminNote}
              </p>
            ) : null}
            <input name="fullName" defaultValue={craftsman.name} placeholder="الاسم في البطاقة" className="input" required />
            <input name="idNumberLast4" placeholder="آخر 4 أرقام من الرقم القومي" className="input" dir="ltr" required />
            <input name="documentImage" defaultValue={craftsman.avatarUrl} placeholder="رابط صورة البطاقة / السجل" className="input" dir="ltr" />
            <input name="workImage" defaultValue={craftsman.coverUrl} placeholder="رابط صورة الورشة أو شغلك" className="input" dir="ltr" />
            <textarea name="notes" placeholder="ملاحظات إضافية للإدارة" className="input sm:col-span-2" />
            <button type="submit" className="btn btn-clay sm:col-span-2">
              <Icon name="shield" className="size-4" />
              إرسال طلب التوثيق
            </button>
          </form>
        ) : null}
      </div>

      {/* Gallery (Photos + Videos) */}
      <div className="card p-6">
        <h2 className="text-xl">معرض الأعمال — صور وفيديوهات ({galleryItems.length})</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {galleryItems.map((item) => (
            <div key={item.id} className="relative overflow-hidden rounded-2xl border border-ink/10 bg-sand-2 p-2">
              {item.mediaType === "video" ? (
                <div className="grid aspect-square place-items-center rounded-xl bg-ink text-sand">
                  <Icon name="video" className="size-8 text-clay-2" />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
              )}
              <p className="mt-1.5 truncate text-xs font-semibold">{item.caption || (item.mediaType === "video" ? "فيديو" : "صورة عمل")}</p>
              <form action={deleteGalleryItemAction} className="mt-1">
                <input type="hidden" name="id" value={item.id} />
                <button type="submit" className="text-[11px] font-semibold text-clay hover:underline">
                  حذف
                </button>
              </form>
            </div>
          ))}
        </div>
        <GalleryAddForm />
      </div>

      {/* Services */}
      <div className="card p-6">
        <h2 className="text-xl">الخدمات والأسعار ({services.length})</h2>
        <ul className="mt-4 space-y-3">
          {services.map((service) => (
            <li key={service.id} className="flex items-start justify-between gap-4 rounded-xl bg-sand-2 p-4">
              <div>
                <p className="font-semibold">{service.title}</p>
                <p className="mt-1 text-sm text-ink-2">{service.description}</p>
                <p className="mt-1 text-xs text-ink-3">
                  {service.price.toLocaleString("ar-EG")} ج.م • {service.unit}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <form action={updateServiceMetaAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={service.id} />
                  <div>
                    <label className="label">السعر</label>
                    <input name="price" type="number" defaultValue={service.price} className="input w-24 px-2 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="label">خصم %</label>
                    <input name="discountPercent" type="number" min={0} max={90} defaultValue={service.discountPercent} className="input w-20 px-2 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="label">ضمان (شهور)</label>
                    <input name="warrantyMonths" type="number" min={0} max={60} defaultValue={service.warrantyMonths} className="input w-24 px-2 py-1.5 text-xs" />
                  </div>
                  <button type="submit" className="btn btn-outline px-3 py-1.5 text-xs">
                    حفظ
                  </button>
                </form>
                <form action={deleteServiceAction}>
                  <input type="hidden" name="id" value={service.id} />
                  <button type="submit" className="btn btn-ghost px-3 py-2 text-xs text-clay">
                    <Icon name="trash" className="size-4" />
                    حذف
                  </button>
                </form>
              </div>
            </li>
          ))}
          {!services.length ? <li className="text-sm text-ink-3">لسه مفيش خدمات مضافة.</li> : null}
        </ul>

        <form action={addServiceAction} className="mt-6 grid gap-3 rounded-2xl border border-dashed border-ink/15 p-4 sm:grid-cols-2">
          <p className="font-semibold sm:col-span-2">إضافة خدمة جديدة</p>
          <input name="title" placeholder="اسم الخدمة" className="input" required />
          <input name="price" type="number" placeholder="السعر" className="input" />
          <input name="unit" placeholder="الوحدة (للمتر / للقطعة)" className="input" defaultValue="للقطعة" />
          <input name="duration" placeholder="المدة (يومان مثلاً)" className="input" />
          <input name="discountPercent" type="number" min={0} max={90} placeholder="خصم % (اختياري)" className="input" />
          <input name="warrantyMonths" type="number" min={0} max={60} placeholder="ضمان بالشهور (اختياري)" className="input" />
          <textarea name="description" placeholder="وصف الخدمة" className="input sm:col-span-2" />
          <button type="submit" className="btn btn-primary sm:col-span-2">
            <Icon name="plus" className="size-4" />
            أضف الخدمة
          </button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------ market (craftsman quoting) ------------------------------ */

async function MarketSection() {
  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const { craftsman } = context;

  const [openReqs, myQuotes] = await Promise.all([
    getOpenMarketplaceRequests({ limit: 30 }),
    getCraftsmanQuotes(craftsman.id),
  ]);

  const quotedReqIds = new Set(myQuotes.map((q) => q.quote.requestId));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">سوق الطلبات وعروض الأسعار</h1>
        <p className="mt-2 text-ink-2">
          تصفح طلبات العملاء المفتوحة، شوف صور المشكلة، وقدّم عرض سعرك عشان العميل يختارك.
        </p>
      </div>

      {/* Open Requests */}
      <div className="space-y-4">
        <h2 className="text-xl">طلبات مفتوحة الآن ({openReqs.length})</h2>
        {openReqs.map((req) => {
          const alreadyQuoted = quotedReqIds.has(req.id);
          const sameSpecialty = req.craft === craftsman.craft;
          return (
            <div key={req.id} className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip text-xs">{req.craft}</span>
                  {sameSpecialty ? (
                    <span className="chip border-clay/40 bg-clay/10 text-[11px] text-clay">
                      يطابق تخصصك
                    </span>
                  ) : null}
                  <span className="text-xs text-ink-3">
                    {req.city} {req.area ? `— ${req.area}` : ""}
                  </span>
                </div>
                <span className="text-xs text-ink-3">{timeAgo(req.createdAt)}</span>
              </div>

              <h3 className="mt-3 text-xl">{req.title}</h3>
              <p className="mt-1 text-sm leading-7 text-ink-2">{req.description}</p>
              <p className="mt-2 text-xs text-ink-3">
                الميزانية المتوقعة:{" "}
                {req.budgetMax > 0 ? `${req.budgetMin}–${req.budgetMax} ج.م` : "مفتوحة"} • الموعد:{" "}
                {req.preferredDate || "مرن"} • {req.quotesCount} عروض مقدمة
              </p>

              {req.attachments.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {req.attachments.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt="" className="size-20 rounded-xl object-cover" />
                  ))}
                </div>
              ) : null}

              {alreadyQuoted ? (
                <p className="mt-4 inline-block rounded-full bg-olive/10 px-4 py-1.5 text-xs font-bold text-olive">
                  قدّمت عرض سعر على هذا الطلب ✓
                </p>
              ) : (
                <form action={submitQuoteAction} className="mt-5 grid gap-3 rounded-2xl border border-ink/10 bg-sand-2 p-4 sm:grid-cols-3">
                  <input type="hidden" name="requestId" value={req.id} />
                  <input name="price" type="number" min={50} placeholder="السعر المقترح (ج.م)" className="input" required />
                  <input name="duration" placeholder="مدة التنفيذ (مثلاً يومان)" className="input" />
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input type="checkbox" name="includesMaterials" className="size-4 accent-clay" />
                    شامل الخامات
                  </label>
                  <input
                    name="notes"
                    placeholder="تفاصيل العرض والضمان…"
                    className="input sm:col-span-2"
                  />
                  <button type="submit" className="btn btn-clay px-4 py-2 text-xs">
                    <Icon name="send" className="size-4" />
                    إرسال عرض السعر
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>

      {/* My Submitted Quotes */}
      <div className="space-y-4">
        <h2 className="text-xl">عروض الأسعار التي قدمتها ({myQuotes.length})</h2>
        {myQuotes.map(({ quote, request }) => (
          <div key={quote.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{request.title}</p>
                <p className="text-xs text-ink-3">
                  {request.trackingCode} • {request.city} • {formatDate(quote.createdAt)}
                </p>
              </div>
              <div className="text-left">
                <p className="font-display text-xl text-clay">{quote.price.toLocaleString("ar-EG")} ج.م</p>
                <span
                  className={`chip text-[11px] ${
                    quote.status === "accepted"
                      ? "border-olive/40 bg-olive/10 text-olive"
                      : quote.status === "rejected"
                        ? "border-clay/40 bg-clay/10 text-clay"
                        : ""
                  }`}
                >
                  {quote.status === "accepted"
                    ? "تم قبول عرضك 🎉"
                    : quote.status === "rejected"
                      ? "تم اختيار عرض آخر"
                      : "بانتظار رد العميل"}
                </span>
              </div>
            </div>
            {quote.status === "accepted" ? (
              <div className="mt-3 rounded-xl bg-olive/10 p-3 text-xs font-semibold text-olive">
                بيانات العميل: {request.customerName} —{" "}
                <a href={`tel:${request.customerPhone}`} dir="ltr" className="underline">
                  {request.customerPhone}
                </a>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- card -------------------------------- */

async function CardSection() {
  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const { craftsman } = context;
  const design = await getCardDesign(craftsman.id);

  const style: CardStyle = design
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">بطاقتي</h1>
        <p className="mt-2 text-ink-2">
          صمّم بطاقتك، نزّلها PNG، وشاركها على واتساب وفيسبوك وتيك توك.
        </p>
      </div>
      <CardDesigner
        data={{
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
          planName: craftsman.planName,
          planBadge: craftsman.planBadge,
        }}
        style={style}
      />
    </div>
  );
}

/* ------------------------------ leads -------------------------------- */

async function LeadsSection() {
  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const { craftsman } = context;
  const leads = await getLeads(craftsman.id);

  const statuses = [
    { key: "new", label: "جديد" },
    { key: "contacted", label: "تم التواصل" },
    { key: "done", label: "مكتمل" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">الطلبات المباشرة</h1>
        <p className="mt-2 text-ink-2">كل طلب عميل وصلك مباشرة من صفحتك أو بطاقتك مع الصور المرفقة.</p>
      </div>

      <div className="card overflow-hidden">
        <ul className="divide-y divide-ink/10">
          {leads.map((lead) => (
            <li key={lead.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{lead.name}</p>
                  {lead.trackingCode ? (
                    <span className="chip text-[10px]" dir="ltr">
                      {lead.trackingCode}
                    </span>
                  ) : null}
                  <span
                    className={`chip text-[11px] ${
                      lead.status === "new"
                        ? "border-clay/40 bg-clay/10 text-clay"
                        : lead.status === "done"
                          ? "border-olive/40 bg-olive/10 text-olive"
                          : ""
                    }`}
                  >
                    {statuses.find((s) => s.key === lead.status)?.label}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-2" dir="ltr">
                  {lead.phone}
                </p>
                {lead.area || lead.preferredDate ? (
                  <p className="mt-1 text-xs text-ink-3">
                    {lead.area ? `المنطقة: ${lead.area}` : ""} {lead.preferredDate ? `• الموعد: ${lead.preferredDate}` : ""}
                  </p>
                ) : null}
                {lead.message ? <p className="mt-2 text-sm text-ink-2">{lead.message}</p> : null}
                {lead.attachments?.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {lead.attachments.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={src} alt="" className="size-16 rounded-xl object-cover" />
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a href={`tel:${lead.phone}`} className="btn btn-outline px-3 py-2 text-xs">
                  <Icon name="phone" className="size-4" />
                  اتصال
                </a>
                <form action={updateLeadAction} className="flex items-center gap-1">
                  <input type="hidden" name="id" value={lead.id} />
                  {statuses.map((status) => (
                    <button
                      key={status.key}
                      type="submit"
                      name="status"
                      value={status.key}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        lead.status === status.key
                          ? "border-ink bg-ink text-sand"
                          : "border-ink/12 text-ink-2 hover:border-ink/35"
                      }`}
                    >
                      {status.label}
                    </button>
                  ))}
                </form>
              </div>
            </li>
          ))}
          {!leads.length ? (
            <li className="p-10 text-center text-ink-3">لسه مفيش طلبات مباشرة.</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

/* ----------------------------- reviews ------------------------------- */

async function ReviewsSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const isAdmin = (await canAccess("reviews.moderate")).allowed;

  if (isAdmin) {
    const rows = await getPendingReviews();
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl">مراجعة التقييمات</h1>
          <p className="mt-2 text-ink-2">انشر أو أخفِ أي تقييم، واحذف نهائيًا التقييمات المسيئة — المتوسط يُعاد حسابه تلقائيًا.</p>
        </div>
        <div className="space-y-4">
          {rows.map((row) => (
            <div key={row.review.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-semibold">
                    {row.review.authorName}
                    {row.review.verifiedJob ? (
                      <span className="chip text-[10px] text-olive">خدمة مكتملة ✓</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-ink-3">
                    على {row.craftsmanName} • {row.review.status === "published" ? "منشور" : "مخفي"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-0.5">
                    {Array.from({ length: row.review.rating }).map((_, i) => (
                      <Icon key={i} name="star" className="size-4 text-gold" filled />
                    ))}
                  </span>
                  <form action={moderateReviewAction} className="flex gap-1">
                    <input type="hidden" name="id" value={row.review.id} />
                    <input type="hidden" name="reply" value={row.review.reply} />
                    <button
                      type="submit"
                      name="status"
                      value="published"
                      className="rounded-lg border border-olive/40 bg-olive/10 px-3 py-1.5 text-[11px] font-semibold text-olive"
                    >
                      نشر
                    </button>
                    <button
                      type="submit"
                      name="status"
                      value="hidden"
                      className="rounded-lg border border-clay/40 bg-clay/10 px-3 py-1.5 text-[11px] font-semibold text-clay"
                    >
                      إخفاء
                    </button>
                  </form>
                  <form action={deleteReviewAction}>
                    <input type="hidden" name="id" value={row.review.id} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg border border-clay bg-clay px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Icon name="trash" className="size-3.5" />
                      حذف نهائي
                    </button>
                  </form>
                </div>
              </div>
              <p className="mt-3 leading-8 text-ink-2">{row.review.comment}</p>
            </div>
          ))}
          {!rows.length ? <p className="text-ink-3">مفيش تقييمات لسه.</p> : null}
        </div>
      </div>
    );
  }

  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const reviews = await getCraftsmanReviews(context.craftsman.id, false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">التقييمات</h1>
        <p className="mt-2 text-ink-2">رد على تقييمات العملاء — الرد بيبني ثقة.</p>
      </div>

      <div className="space-y-4">
        {reviews.map((review) => (
          <div key={review.id} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{review.authorName}</p>
                <p className="text-xs text-ink-3">{review.status === "published" ? "منشور" : "مخفي"}</p>
              </div>
              <span className="flex items-center gap-0.5">
                {Array.from({ length: review.rating }).map((_, i) => (
                  <Icon key={i} name="star" className="size-4 text-gold" filled />
                ))}
              </span>
            </div>
            <p className="mt-3 leading-8 text-ink-2">{review.comment}</p>
            {review.reply ? (
              <p className="mt-3 rounded-xl bg-sand-2 p-3 text-sm text-ink-2">ردك: {review.reply}</p>
            ) : null}
            <form action={replyReviewAction} className="mt-4 flex gap-2">
              <input type="hidden" name="id" value={review.id} />
              <input name="reply" defaultValue={review.reply} placeholder="اكتب ردك على العميل…" className="input flex-1" />
              <button type="submit" className="btn btn-primary">
                <Icon name="send" className="size-4" />
                رد
              </button>
            </form>
          </div>
        ))}
        {!reviews.length ? <p className="text-ink-3">مفيش تقييمات لسه على ملفك.</p> : null}
      </div>
    </div>
  );
}

/* ------------------------------- team -------------------------------- */

async function TeamSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const members = await getStaff(user.id);
  const teamAccess = await canAccess("team.view");
  const myPermissions = teamAccess.access?.permissions ?? new Set<PermissionKey>();
  const isPlatformOwner = teamAccess.access?.role === "owner";
  const teamGroups = PERMISSION_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        !OWNER_ONLY_KEYS.includes(item.key) &&
        (isPlatformOwner || myPermissions.has(item.key)) &&
        (teamAccess.access?.scope !== "workspace" || DELEGABLE_WORKSPACE_KEYS.includes(item.key)),
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">طاقم العمل والصلاحيات</h1>
        <p className="mt-2 text-ink-2">ضيف أعضاء وحدد صلاحيات كل واحد بالتفصيل — وتقدر تغيّرها في أي وقت.</p>
      </div>

      <div className="space-y-4">
        {members.map((member) => (
          <div key={member.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-clay/12 font-display text-lg font-bold text-clay">
                  {member.name.slice(0, 1)}
                </span>
                <div>
                  <p className="font-semibold">{member.name}</p>
                  <p className="text-xs text-ink-3" dir="ltr">
                    {member.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="chip text-[11px]">{ROLES.find((r) => r.key === member.role)?.label ?? member.role}</span>
                <span
                  className={`chip text-[11px] ${
                    member.status === "active" ? "border-olive/40 text-olive" : "border-clay/40 text-clay"
                  }`}
                >
                  {member.status === "active" ? "نشط" : member.status === "invited" ? "دعوة بانتظار تسجيل العضو" : "موقوف"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {member.permissions.map((permission) => (
                <span key={permission} className="chip text-[11px]">
                  {permission}
                </span>
              ))}
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-clay">تعديل الصلاحيات</summary>
              <form action={updateStaffAction} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={member.id} />
                <div className="flex flex-wrap gap-3">
                  <select name="role" defaultValue={member.role} className="input sm:w-48">
                    {TEAM_ROLES.map((role) => (
                      <option key={role.key} value={role.key}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                  <select name="status" defaultValue={member.status} className="input sm:w-40">
                    <option value="active">نشط</option>
                    <option value="suspended">موقوف</option>
                  </select>
                </div>

                {teamGroups.map((group) => (
                  <div key={group.group}>
                    <p className="mb-2 text-xs font-bold text-ink-3">{group.group}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {group.items.map((item) => (
                        <label key={item.key} className="flex items-start gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="permissions"
                            value={item.key}
                            defaultChecked={member.permissions.includes(item.key)}
                            className="mt-1 size-4 accent-clay"
                          />
                          <span>
                            <span className="block font-medium">{item.label}</span>
                            <span className="text-xs text-ink-3">{item.hint}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <button type="submit" className="btn btn-primary">
                  <Icon name="check" className="size-4" strokeWidth={2.4} />
                  حفظ الصلاحيات
                </button>
              </form>
            </details>

            <form action={removeStaffAction} className="mt-4">
              <input type="hidden" name="id" value={member.id} />
              <button type="submit" className="btn btn-ghost px-3 py-2 text-xs text-clay">
                <Icon name="trash" className="size-4" />
                إزالة من الطاقم
              </button>
            </form>
          </div>
        ))}
        {!members.length ? (
          <p className="card p-8 text-center text-ink-3">لسه مفيش أعضاء في الطاقم. ابدأ من تحت.</p>
        ) : null}
      </div>

      <form action={addStaffAction} className="card space-y-4 p-6">
        <h2 className="text-xl">إضافة عضو جديد</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-name">
              الاسم
            </label>
            <input id="s-name" name="name" className="input" required />
          </div>
          <div>
            <label className="label" htmlFor="s-email">
              الإيميل (يسجّل به العضو حسابه وكلمة سره من صفحة «حساب جديد»)
            </label>
            <input id="s-email" name="email" type="email" className="input" dir="ltr" required />
          </div>
          <div>
            <label className="label" htmlFor="s-phone">
              الموبايل
            </label>
            <input id="s-phone" name="phone" className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-role">
              الدور
            </label>
            <select id="s-role" name="role" defaultValue="viewer" className="input">
              {TEAM_ROLES.map((role) => (
                <option key={role.key} value={role.key}>
                  {role.label} — {role.hint}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <p className="label">الصلاحيات (لو ما اخترتش، هتاخد صلاحيات الدور)</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {teamGroups.flatMap((group) => group.items).map((item) => (
              <label key={item.key} className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="permissions" value={item.key} className="mt-1 size-4 accent-clay" />
                <span>
                  <span className="block font-medium">{item.label}</span>
                  <span className="text-xs text-ink-3">{item.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn-clay">
          <Icon name="plus" className="size-4" />
          إضافة عضو
        </button>
      </form>
    </div>
  );
}

/* --------------------------- subscription ---------------------------- */

async function SubscriptionSection() {
  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const { craftsman } = context;
  const plans = await getPlans(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">الاشتراك والترقية</h1>
          <p className="mt-2 text-ink-2">اختار الباقة المناسبة وادفع بالمحفظة، والتفعيل بعد المراجعة.</p>
        </div>
        <Link href="/checkout" className="btn btn-primary px-4 py-2 text-xs">
          <Icon name="wallet" className="size-4" />
          صفحة الدفع
        </Link>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-ink-3">خطتك الحالية</p>
            <p className="font-display text-3xl">{craftsman.planName}</p>
            <p className="mt-1 text-sm text-ink-2">
              {craftsman.planPrice === 0
                ? "مجاناً للأبد"
                : `${craftsman.planPrice} ج.م / ${craftsman.planPeriod === "year" ? "سنة" : "شهر"}`}
            </p>
          </div>
          <span
            className="rounded-full px-4 py-2 text-sm font-bold"
            style={{
              background: craftsman.planAccent,
              color: contrastText(craftsman.planAccent),
            }}
          >
            {craftsman.planBadge || craftsman.planName}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => (
          <div key={plan.id} className={`card p-5 ${craftsman.planId === plan.id ? "border-clay" : ""}`}>
            <div className="flex items-center justify-between">
              <div>
                <span className="chip mb-1 text-[10px]">
                  {PLAN_CATEGORIES.find((c) => c.key === plan.category)?.label ?? "باقة"}
                </span>
                <h3 className="text-xl">{plan.name}</h3>
              </div>
              <span className="font-display text-xl">
                {plan.price === 0 ? "مجاناً" : `${plan.price} ج.م`}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-3">{plan.tagline}</p>
            <ul className="mt-4 space-y-2 text-sm text-ink-2">
              {plan.features.slice(0, 4).map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Icon name="check" className="size-4 text-clay" strokeWidth={2.6} />
                  {feature}
                </li>
              ))}
            </ul>
            {plan.price > 0 ? (
              <Link
                href={`/checkout?plan=${plan.slug}`}
                className={`btn w-full justify-center ${craftsman.planId === plan.id ? "btn-outline" : "btn-primary"}`}
              >
                <Icon name="wallet" className="size-4" />
                {craftsman.planId === plan.id ? "تجديد الباقة" : "الدفع والتفعيل"}
              </Link>
            ) : (
              <form action={changeSubscriptionAction} className="mt-2">
                <input type="hidden" name="planId" value={plan.id} />
                <button
                  type="submit"
                  disabled={craftsman.planId === plan.id}
                  className="btn btn-outline w-full disabled:opacity-40"
                >
                  {craftsman.planId === plan.id ? "خطتك الحالية" : "التحويل للباقة المجانية"}
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- plans (admin) ------------------------------- */

async function PlansSection() {
  const plans = await getPlans(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">الباقات والاشتراكات</h1>
        <p className="mt-2 text-ink-2">
          تحكم مرن في الباقات المجانية، باقات الحرفيين، باقات الظهور المميز، وباقات الشركات
          والمؤسسات.
        </p>
      </div>

      <div className="space-y-4">
        {plans.map((plan) => (
          <div key={plan.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="grid size-10 place-items-center rounded-xl text-ink"
                  style={{ background: plan.accent }}
                >
                  <Icon name="crown" className="size-5" />
                </span>
                <div>
                  <p className="font-display text-xl">{plan.name}</p>
                  <p className="text-xs text-ink-3">
                    {PLAN_CATEGORIES.find((c) => c.key === plan.category)?.label} •{" "}
                    {plan.price === 0 ? "مجاناً" : `${plan.price} ج.م / ${plan.period}`} • أولوية البحث:{" "}
                    +{plan.searchBoost} • {plan.active ? "مفعّلة" : "موقوفة"}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <form action={togglePlanAction}>
                  <input type="hidden" name="id" value={plan.id} />
                  <input type="hidden" name="active" value={plan.active ? "false" : "true"} />
                  <button type="submit" className="btn btn-ghost px-3 py-2 text-xs">
                    {plan.active ? "إيقاف" : "تفعيل"}
                  </button>
                </form>
                <form action={deletePlanAction}>
                  <input type="hidden" name="id" value={plan.id} />
                  <button type="submit" className="btn btn-ghost px-3 py-2 text-xs text-clay">
                    <Icon name="trash" className="size-4" />
                    حذف
                  </button>
                </form>
              </div>
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-clay">تعديل الباقة</summary>
              <form action={updatePlanAction} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={plan.id} />
                <input name="name" defaultValue={plan.name} placeholder="اسم الخطة" className="input" />
                <select name="category" defaultValue={plan.category} className="input">
                  {PLAN_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input name="badge" defaultValue={plan.badge} placeholder="الشارة" className="input" />
                <input name="tagline" defaultValue={plan.tagline} placeholder="وصف قصير" className="input" />
                <input name="price" type="number" defaultValue={plan.price} placeholder="السعر" className="input" />
                <select name="period" defaultValue={plan.period} className="input">
                  <option value="month">شهري</option>
                  <option value="year">سنوي</option>
                  <option value="once">مرة واحدة</option>
                </select>
                <input name="accent" defaultValue={plan.accent} placeholder="اللون" className="input" dir="ltr" />
                <input
                  name="searchBoost"
                  type="number"
                  defaultValue={plan.searchBoost}
                  placeholder="أولوية البحث (0-100)"
                  className="input"
                />
                <input name="maxPhotos" type="number" defaultValue={plan.maxPhotos} placeholder="حد الصور" className="input" />
                <input name="maxServices" type="number" defaultValue={plan.maxServices} placeholder="حد الخدمات" className="input" />
                <input name="teamSeats" type="number" defaultValue={plan.teamSeats} placeholder="أعضاء الطاقم" className="input" />
                <textarea
                  name="features"
                  defaultValue={plan.features.join("\n")}
                  placeholder="ميزة واحدة في كل سطر"
                  className="input min-h-28 sm:col-span-2"
                />
                <div className="flex flex-wrap gap-4 sm:col-span-2">
                  {[
                    ["analytics", "إحصائيات", plan.analytics],
                    ["customCard", "بطاقة مخصصة", plan.customCard],
                    ["prioritySupport", "دعم أولوية", plan.prioritySupport],
                    ["featured", "مميزة", plan.featured],
                    ["active", "مفعّلة", plan.active],
                  ].map(([key, label, checked]) => (
                    <label key={String(key)} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name={String(key)}
                        defaultChecked={Boolean(checked)}
                        className="size-4 accent-clay"
                      />
                      {String(label)}
                    </label>
                  ))}
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="btn btn-primary">
                    <Icon name="check" className="size-4" strokeWidth={2.4} />
                    حفظ التعديلات
                  </button>
                </div>
              </form>
            </details>
          </div>
        ))}
      </div>

      <form action={createPlanAction} className="card space-y-3 p-6">
        <h2 className="text-xl">باقة جديدة</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="name" placeholder="اسم الباقة" className="input" required />
          <select name="category" defaultValue="craftsman" className="input">
            {PLAN_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <input name="slug" placeholder="المعرّف (مثال: enterprise)" className="input" dir="ltr" />
          <input name="tagline" placeholder="وصف قصير" className="input" />
          <input name="price" type="number" placeholder="السعر" className="input" />
          <input name="searchBoost" type="number" placeholder="أولوية البحث (0-100)" className="input" defaultValue={20} />
          <input name="teamSeats" type="number" placeholder="عدد أعضاء الطاقم" className="input" defaultValue={5} />
          <input name="accent" defaultValue="#c8553d" placeholder="اللون" className="input" dir="ltr" />
          <textarea name="features" placeholder="ميزة واحدة في كل سطر" className="input sm:col-span-2" />
        </div>
        <button type="submit" className="btn btn-clay">
          <Icon name="plus" className="size-4" />
          إضافة الباقة
        </button>
      </form>
    </div>
  );
}

/* ----------------------------- craftsmen (admin) ----------------------------- */

async function CraftsmenSection() {
  const rows = (await getAdminCraftsmen()).sort(
    (a, b) => Number(b.status === "pending") - Number(a.status === "pending"),
  );
  const pendingTotal = rows.filter((row) => row.status === "pending").length;
  const plans = await getPlans(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">إدارة الحرفيين والشركات</h1>
        <p className="mt-2 text-ink-2">{pendingTotal} حساب بانتظار التفعيل. تفعيل الحساب يُظهر الملف للعملاء فقط وليس توثيقًا للهوية — التوثيق له قسم مستقل.</p>
      </div>

      <div className="card overflow-hidden">
        <ul className="divide-y divide-ink/10">
          {rows.map((craftsman) => (
            <li key={craftsman.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-sand-2">
                  {craftsman.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={craftsman.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-display font-bold">{craftsman.name.slice(0, 1)}</span>
                  )}
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {craftsman.name}
                    {craftsman.verified ? (
                      <span className="chip border-olive/40 text-[10px] text-olive">موثّق</span>
                    ) : null}
                    {craftsman.featured ? (
                      <span className="chip border-clay/40 text-[10px] text-clay">مميّز</span>
                    ) : null}
                    {craftsman.accountType === "company" ? (
                      <span className="chip text-[10px]">شركة</span>
                    ) : null}
                    {craftsman.status !== "active" ? (
                      <span className="chip border-clay/40 bg-clay/10 text-[10px] text-clay">{CRAFTSMAN_STATUS_LABELS[craftsman.status] ?? craftsman.status}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-ink-3">
                    {craftsman.craft} • {craftsman.city} • <span dir="ltr">{craftsman.phone}</span> • {craftsman.planName} •{" "}
                    {(craftsman.ratingTenths / 10).toFixed(1)} ★
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {craftsman.status === "pending" || craftsman.status === "rejected" ? (
                  <form action={adminCraftsmanAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={craftsman.id} />
                    <input type="hidden" name="action" value="status" />
                    <button type="submit" name="status" value="active" className="btn btn-primary px-3 py-2 text-xs">
                      <Icon name="check" className="size-4" strokeWidth={2.4} />
                      تفعيل الحساب
                    </button>
                    {craftsman.status === "pending" ? (
                      <button type="submit" name="status" value="rejected" className="btn btn-ghost px-3 py-2 text-xs text-clay">
                        رفض الطلب
                      </button>
                    ) : null}
                  </form>
                ) : null}
                <form action={adminCraftsmanAction}>
                  <input type="hidden" name="id" value={craftsman.id} />
                  <input type="hidden" name="action" value="verify" />
                  <button type="submit" className="btn btn-ghost px-3 py-2 text-xs">
                    <Icon name="shield" className="size-4" />
                    {craftsman.verified ? "إلغاء التوثيق" : "توثيق"}
                  </button>
                </form>
                <form action={adminCraftsmanAction}>
                  <input type="hidden" name="id" value={craftsman.id} />
                  <input type="hidden" name="action" value="feature" />
                  <button type="submit" className="btn btn-ghost px-3 py-2 text-xs">
                    <Icon name="crown" className="size-4" />
                    {craftsman.featured ? "إلغاء التمييز" : "تمييز"}
                  </button>
                </form>
                <AutoSubmitSelect
                  name="status"
                  defaultValue={craftsman.status}
                  className="input w-32 px-2 py-1.5 text-xs"
                  formAction={adminCraftsmanAction}
                  hidden={[
                    { name: "id", value: craftsman.id },
                    { name: "action", value: "status" },
                  ]}
                  options={[
                    { value: "active", label: "نشط" },
                    { value: "pending", label: "بانتظار" },
                    { value: "rejected", label: "مرفوض" },
                    { value: "suspended", label: "موقوف" },
                    { value: "banned", label: "محظور" },
                  ]}
                />
                <AutoSubmitSelect
                  name="planId"
                  defaultValue={String(craftsman.planId ?? "")}
                  className="input w-36 px-2 py-1.5 text-xs"
                  formAction={adminCraftsmanAction}
                  hidden={[
                    { name: "id", value: craftsman.id },
                    { name: "action", value: "plan" },
                  ]}
                  options={[
                    { value: "", label: "بدون خطة" },
                    ...plans.map((plan) => ({ value: String(plan.id), label: plan.name })),
                  ]}
                />
                <Link href={`/craftsmen/${craftsman.slug}`} className="btn btn-outline px-3 py-2 text-xs">
                  <Icon name="eye" className="size-4" />
                  الملف
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------ users & ban (admin) ------------------------------ */

async function UsersSection() {
  const rows = await getAdminUsers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">العملاء وحظر الحسابات</h1>
        <p className="mt-2 text-ink-2">متابعة حسابات العملاء والحرفيين والطاقم وإمكانية الحظر الفوري.</p>
      </div>

      <div className="card overflow-hidden">
        <ul className="divide-y divide-ink/10">
          {rows.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {u.name}
                  <span className="chip text-[10px]">
                    {u.role === "owner"
                      ? "مالك"
                      : u.role === "admin"
                        ? "مدير"
                        : u.role === "moderator" || u.role === "staff"
                          ? "مشرف"
                          : u.role === "customer"
                            ? "عميل"
                            : "حرفي"}
                  </span>
                  {u.status === "banned" ? (
                    <span className="chip border-clay bg-clay/15 text-[10px] text-clay">محظور</span>
                  ) : null}
                </p>
                <p className="text-xs text-ink-3" dir="ltr">
                  {u.email} • {u.phone}
                </p>
              </div>

              {u.role !== "owner" && u.role !== "admin" ? (
                <form action={adminUserAction}>
                  <input type="hidden" name="userId" value={u.id} />
                  <input type="hidden" name="status" value={u.status === "banned" ? "active" : "banned"} />
                  <button
                    type="submit"
                    className={`btn px-3 py-2 text-xs ${u.status === "banned" ? "btn-outline" : "btn-ghost text-clay"}`}
                  >
                    <Icon name="ban" className="size-4" />
                    {u.status === "banned" ? "إلغاء الحظر" : "حظر الحساب"}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------ verifications (admin) ------------------------------ */

async function VerificationsSection() {
  const rows = await getAdminVerifications();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">مراجعة وتوثيق الحرفيين</h1>
        <p className="mt-2 text-ink-2">راجع مستندات الحرفيين وامنحهم شارة الحرفي الموثّق.</p>
      </div>

      <div className="space-y-4">
        {rows.map(({ verification, craftsmanName, craftsmanSlug, craft, city, verified }) => (
          <div key={verification.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link href={`/craftsmen/${craftsmanSlug}`} className="font-display text-xl hover:text-clay">
                  {craftsmanName}
                </Link>
                <p className="text-xs text-ink-3">
                  {craft} • {city} • الاسم بالمستند: {verification.fullName} • آخر 4 أرقام:{" "}
                  <span dir="ltr">{verification.idNumberLast4}</span>
                </p>
                {verification.notes ? <p className="mt-2 text-sm text-ink-2">{verification.notes}</p> : null}
              </div>
              <span
                className={`chip text-xs ${
                  verification.status === "approved" || verified
                    ? "border-olive/40 bg-olive/10 text-olive"
                    : verification.status === "rejected"
                      ? "border-clay/40 bg-clay/10 text-clay"
                      : "border-gold/50 bg-gold/15"
                }`}
              >
                {verification.status === "approved"
                  ? "مقبول ✓"
                  : verification.status === "rejected"
                    ? "مرفوض"
                    : "بانتظار المراجعة"}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              {verification.documentImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={verification.documentImage} alt="مستند" className="h-24 w-32 rounded-xl object-cover" />
              ) : null}
              {verification.workImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={verification.workImage} alt="الورشة" className="h-24 w-32 rounded-xl object-cover" />
              ) : null}
            </div>

            <form action={reviewVerificationAction} className="mt-4 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={verification.id} />
              <input name="adminNote" placeholder="ملاحظة للحرفي (اختياري)" className="input flex-1" />
              <button type="submit" name="status" value="approved" className="btn btn-primary px-4 py-2 text-xs">
                <Icon name="shield" className="size-4" />
                اعتماد وتوثيق
              </button>
              <button type="submit" name="status" value="rejected" className="btn btn-ghost px-4 py-2 text-xs text-clay">
                رفض
              </button>
            </form>
          </div>
        ))}
        {!rows.length ? <p className="card p-8 text-center text-ink-3">لا توجد طلبات توثيق.</p> : null}
      </div>
    </div>
  );
}

/* ------------------------------ requests (admin) ------------------------------ */

async function AdminRequestsSection() {
  const rows = await getAdminRequests();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">إدارة طلبات الخدمات والعروض</h1>
        <p className="mt-2 text-ink-2">كل طلبات العملاء في السوق وعروض الأسعار المرتبطة بها.</p>
      </div>

      <div className="space-y-4">
        {rows.map((req) => {
          const st = REQUEST_STATUS_MAP[req.status] ?? REQUEST_STATUS_MAP.open;
          return (
            <div key={req.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="chip text-[11px]" dir="ltr">
                    {req.trackingCode}
                  </span>
                  <span className="ms-2 font-semibold">{req.title}</span>
                </div>
                <span className={`chip text-[11px] ${st.tone}`}>{st.label}</span>
              </div>
              <p className="mt-2 text-xs text-ink-3">
                العميل: {req.customerName} ({req.customerPhone}) • {req.craft} • {req.city} •{" "}
                {req.quotes.length} عروض
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <AutoSubmitSelect
                  name="status"
                  defaultValue={req.status}
                  className="input w-44 px-2 py-1.5 text-xs"
                  formAction={adminRequestAction}
                  hidden={[
                    { name: "id", value: req.id },
                    { name: "action", value: "status" },
                  ]}
                  options={Object.entries(REQUEST_STATUS_MAP).map(([key, v]) => ({
                    value: key,
                    label: v.label,
                  }))}
                />
                <form action={adminRequestAction}>
                  <input type="hidden" name="id" value={req.id} />
                  <input type="hidden" name="action" value="delete" />
                  <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs text-clay">
                    <Icon name="trash" className="size-4" />
                    حذف
                  </button>
                </form>
              </div>
            </div>
          );
        })}
        {!rows.length ? <p className="card p-8 text-center text-ink-3">لا توجد طلبات حتى الآن.</p> : null}
      </div>
    </div>
  );
}

/* ------------------------------ taxonomy (admin) ------------------------------ */

async function TaxonomySection() {
  const [specs, locs] = await Promise.all([getSpecialties(false), getLocations(false)]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">التخصصات والمحافظات والمناطق</h1>
        <p className="mt-2 text-ink-2">أضف تخصصات جديدة أو عدّل المحافظات والمناطق الظاهرة في البحث.</p>
      </div>

      {/* Specialties */}
      <div className="card space-y-4 p-6">
        <h2 className="text-xl">التخصصات الحرفية ({specs.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {specs.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-sand-2 p-3">
              <div className="flex items-center gap-2">
                <Icon name={s.icon} className="size-5 text-clay" />
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-[11px] text-ink-3">{s.active ? "مفعّل" : "موقوف"}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <form action={toggleSpecialtyAction}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="active" value={s.active ? "false" : "true"} />
                  <button type="submit" className="btn btn-ghost px-2.5 py-1 text-xs">
                    {s.active ? "إيقاف" : "تفعيل"}
                  </button>
                </form>
                <form action={deleteSpecialtyAction}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className="btn btn-ghost px-2.5 py-1 text-xs text-clay">
                    حذف
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>

        <form action={createSpecialtyAction} className="grid gap-3 rounded-2xl border border-dashed border-ink/15 p-4 sm:grid-cols-3">
          <input name="name" placeholder="اسم التخصص (مثلاً: ألوميتال)" className="input" required />
          <input name="icon" placeholder="الأيقونة (tools / hammer / plug)" className="input" defaultValue="tools" dir="ltr" />
          <button type="submit" className="btn btn-clay">
            <Icon name="plus" className="size-4" />
            إضافة تخصص
          </button>
        </form>
      </div>

      {/* Locations */}
      <div className="card space-y-4 p-6">
        <h2 className="text-xl">المحافظات والمناطق ({locs.length})</h2>
        <div className="space-y-3">
          {locs.map((l) => (
            <div key={l.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-sand-2 p-4">
              <div>
                <p className="font-semibold">{l.governorate}</p>
                <p className="mt-1 text-xs text-ink-2">المناطق: {l.areas.join("، ")}</p>
              </div>
              <form action={deleteLocationAction}>
                <input type="hidden" name="id" value={l.id} />
                <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs text-clay">
                  حذف
                </button>
              </form>
            </div>
          ))}
        </div>

        <form action={upsertLocationAction} className="grid gap-3 rounded-2xl border border-dashed border-ink/15 p-4 sm:grid-cols-2">
          <input name="governorate" placeholder="اسم المحافظة (أو تحديث موجودة)" className="input" required />
          <input name="areas" placeholder="المناطق مفصولة بفاصلة (مدينة نصر، المعادي…)" className="input" required />
          <input name="lat" type="number" step="0.0001" defaultValue="30.0444" placeholder="خط العرض" className="input" dir="ltr" />
          <input name="lng" type="number" step="0.0001" defaultValue="31.2357" placeholder="خط الطول" className="input" dir="ltr" />
          <button type="submit" className="btn btn-primary sm:col-span-2">
            حفظ المحافظة والمناطق
          </button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------ ads (admin) ------------------------------ */

async function AdsSection() {
  const rows = await getAdminAds();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">إدارة إعلانات المحلات والشركات</h1>
        <p className="mt-2 text-ink-2">اعرض إعلانات محلات الأدوات والدهانات والشركات وتابع النقرات.</p>
      </div>

      <div className="space-y-3">
        {rows.map((ad) => (
          <div key={ad.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip text-[11px]">{ad.badge}</span>
                <span className="text-xs font-semibold text-ink-3">{ad.advertiserName}</span>
                <span className="chip text-[10px]">
                  {AD_PLACEMENTS.find((p) => p.key === ad.placement)?.label}
                </span>
              </div>
              <p className="mt-2 font-semibold">{ad.title}</p>
              <p className="text-xs text-ink-3">النقرات: {ad.clicks} • {ad.active ? "نشط" : "موقوف"}</p>
            </div>
            <div className="flex gap-2">
              <form action={toggleAdAction}>
                <input type="hidden" name="id" value={ad.id} />
                <input type="hidden" name="active" value={ad.active ? "false" : "true"} />
                <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs">
                  {ad.active ? "إيقاف" : "تفعيل"}
                </button>
              </form>
              <form action={deleteAdAction}>
                <input type="hidden" name="id" value={ad.id} />
                <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs text-clay">
                  حذف
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      <form action={createAdAction} className="card space-y-3 p-6">
        <h2 className="text-xl">إعلان جديد</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="advertiserName" placeholder="اسم المحل أو الشركة" className="input" required />
          <input name="title" placeholder="عنوان الإعلان" className="input" required />
          <input name="badge" placeholder="الشارة (مثال: إعلان شركة دهانات)" className="input" defaultValue="إعلان مموّل" />
          <select name="placement" defaultValue="directory" className="input">
            {AD_PLACEMENTS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
          <input name="imageUrl" placeholder="رابط الصورة" className="input" defaultValue="/images/crafts/craft-1.jpg" dir="ltr" />
          <input name="linkUrl" placeholder="رابط الوجهة" className="input" defaultValue="/craftsmen" dir="ltr" />
          <input name="ctaLabel" placeholder="نص الزر" className="input" defaultValue="تصفح العرض" />
          <input name="city" placeholder="المحافظة (اختياري)" className="input" />
          <textarea name="description" placeholder="وصف الإعلان" className="input sm:col-span-2" />
        </div>
        <button type="submit" className="btn btn-clay">
          <Icon name="plus" className="size-4" />
          نشر الإعلان
        </button>
      </form>
    </div>
  );
}

/* ------------------------------ reports (admin) ------------------------------ */

async function ReportsSection() {
  const rows = await getAdminReports();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">البلاغات ومكافحة الحسابات الوهمية</h1>
        <p className="mt-2 text-ink-2">راجع بلاغات المستخدمين واتخذ إجراء فوري بحق الحسابات المخالفة.</p>
      </div>

      <div className="space-y-4">
        {rows.map(({ report, craftsmanName, craftsmanSlug }) => (
          <div key={report.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-clay">{report.reason}</p>
                <p className="mt-1 text-xs text-ink-3">
                  المُبلّغ: {report.reporterName} ({report.reporterPhone || "بدون رقم"}) •{" "}
                  {formatDate(report.createdAt)}
                </p>
                {craftsmanName ? (
                  <p className="mt-1 text-xs">
                    الحساب المبلّغ عنه:{" "}
                    <Link href={`/craftsmen/${craftsmanSlug}`} className="font-semibold underline">
                      {craftsmanName}
                    </Link>
                  </p>
                ) : null}
                {report.details ? <p className="mt-2 text-sm text-ink-2">{report.details}</p> : null}
              </div>
              <span className="chip text-xs">
                {report.status === "open"
                  ? "مفتوح"
                  : report.status === "resolved"
                    ? "تم الحل"
                    : "مغلق"}
              </span>
            </div>

            <form action={adminReportAction} className="mt-4 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={report.id} />
              <input name="adminNote" defaultValue={report.adminNote} placeholder="ملاحظة الإدارة" className="input flex-1" />
              {report.craftsmanId ? (
                <button
                  type="submit"
                  name="action"
                  value="ban_target"
                  className="btn btn-clay px-3 py-2 text-xs"
                >
                  <Icon name="ban" className="size-4" />
                  حظر الحساب المخالف
                </button>
              ) : null}
              <button type="submit" name="status" value="resolved" className="btn btn-primary px-3 py-2 text-xs">
                تمت المعالجة
              </button>
              <button type="submit" name="status" value="dismissed" className="btn btn-ghost px-3 py-2 text-xs">
                رفض البلاغ
              </button>
            </form>
          </div>
        ))}
        {!rows.length ? <p className="card p-8 text-center text-ink-3">لا توجد بلاغات مفتوحة.</p> : null}
      </div>
    </div>
  );
}

/* ------------------------------ settings (admin) ------------------------------ */

async function SettingsSection() {
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">إعدادات المنصة</h1>
        <p className="mt-2 text-ink-2">الهوية، الألوان، النصوص، وروابط التواصل.</p>
      </div>

      <form action={updateSettingsAction} className="card space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-siteName">
              اسم المنصة
            </label>
            <input id="s-siteName" name="siteName" defaultValue={settings.siteName} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="s-tagline">
              الوصف المختصر
            </label>
            <input id="s-tagline" name="tagline" defaultValue={settings.tagline} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="s-primary">
              اللون الأساسي
            </label>
            <input
              id="s-primary"
              name="primary"
              type="color"
              defaultValue={settings.primary}
              className="h-11 w-full cursor-pointer rounded-xl border border-ink/15 bg-white p-1"
            />
          </div>
          <div>
            <label className="label" htmlFor="s-secondary">
              اللون الثانوي
            </label>
            <input
              id="s-secondary"
              name="secondary"
              type="color"
              defaultValue={settings.secondary}
              className="h-11 w-full cursor-pointer rounded-xl border border-ink/15 bg-white p-1"
            />
          </div>
          <div>
            <label className="label" htmlFor="s-heroTitle">
              عنوان الصفحة الرئيسية
            </label>
            <input id="s-heroTitle" name="heroTitle" defaultValue={settings.heroTitle} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="s-phone">
              تليفون التواصل
            </label>
            <input id="s-phone" name="phone" defaultValue={settings.phone} className="input" dir="ltr" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-heroSubtitle">
              النص التعريفي
            </label>
            <textarea
              id="s-heroSubtitle"
              name="heroSubtitle"
              defaultValue={settings.heroSubtitle}
              className="input min-h-24"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-announcement">
              شريط الإعلان
            </label>
            <input id="s-announcement" name="announcement" defaultValue={settings.announcement} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="s-email">
              بريد الدعم
            </label>
            <input id="s-email" name="email" defaultValue={settings.email} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-whatsapp">
              واتساب الدعم
            </label>
            <input id="s-whatsapp" name="whatsapp" defaultValue={settings.whatsapp} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-facebook">
              فيسبوك
            </label>
            <input id="s-facebook" name="facebook" defaultValue={settings.facebook} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-tiktok">
              تيك توك
            </label>
            <input id="s-tiktok" name="tiktok" defaultValue={settings.tiktok} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-instagram">
              انستجرام
            </label>
            <input id="s-instagram" name="instagram" defaultValue={settings.instagram} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-terms">
              تاريخ آخر تحديث للشروط
            </label>
            <input id="s-terms" name="termsUpdatedAt" defaultValue={settings.termsUpdatedAt} className="input" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="s-privacy">
              تاريخ آخر تحديث للخصوصية
            </label>
            <input
              id="s-privacy"
              name="privacyUpdatedAt"
              defaultValue={settings.privacyUpdatedAt}
              className="input"
              dir="ltr"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-gsc">
              كود تحقق Google Search Console (محتوى وسم meta)
            </label>
            <input
              id="s-gsc"
              name="googleVerification"
              defaultValue={settings.googleVerification}
              className="input"
              dir="ltr"
              placeholder="مثال: abc123... من Search Console › التحقق › وسم HTML"
            />
            <p className="mt-1 text-xs text-ink-3">
              بيتضاف تلقائياً كوسم تحقق في كل الصفحات، وsitemap.xml وrobots.txt جاهزين للفهرسة.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="s-ttl">
              مدة الاحتفاظ بصور المشاكل (أيام)
            </label>
            <input
              id="s-ttl"
              name="attachmentTtlDays"
              type="number"
              min={1}
              max={365}
              defaultValue={settings.attachmentTtlDays}
              className="input"
            />
            <p className="mt-1 text-xs text-ink-3">
              بعد المدة دي بتتمسح مراجع الصور من قاعدة البيانات تلقائياً (وبيتمسح الملفات من
              Supabase Storage عبر cron).
            </p>
          </div>
          <div>
            <label className="label" htmlFor="s-dev">
              رابط المطور (EL-Sayed Hasan) في الفوتر
            </label>
            <input
              id="s-dev"
              name="developerUrl"
              defaultValue={settings.developerUrl}
              className="input"
              dir="ltr"
              placeholder="https://your-portfolio.com"
            />
            <p className="mt-1 text-xs text-ink-3">
              هنا تحط اللينك بتاعك أول ما تجهزه — الاسم بيظهر بلون مميز في الفوتر وعند الضغط بيفتح
              الرابط. (أو ضع NEXT_PUBLIC_DEVELOPER_URL في البيئة.)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-sand-2 p-4">
          <div className="flex-1 text-sm">
            <p className="font-semibold">توفير مساحة قاعدة البيانات</p>
            <p className="text-xs text-ink-3">
              امسح الآن مراجع صور المشاكل المنتهية فوراً (بدل الانتظار للـ cron الساعة).
            </p>
          </div>
          <button type="submit" formAction={purgeAttachmentsNowAction} className="btn btn-outline px-4 py-2 text-xs">
            <Icon name="trash" className="size-4" />
            تنظيف الآن
          </button>
        </div>

        <div className="flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="announcementOn" defaultChecked={settings.announcementOn} className="size-4 accent-clay" />
            إظهار شريط الإعلان
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="motion" defaultChecked={settings.motion} className="size-4 accent-clay" />
            تفعيل الحركات والانتقالات
          </label>
        </div>

        <button type="submit" className="btn btn-primary">
          <Icon name="check" className="size-4" strokeWidth={2.4} />
          حفظ الإعدادات
        </button>
      </form>
    </div>
  );
}

/* ------------------------------ calendar (craftsman) ------------------------------ */

async function CalendarSection() {
  const context = await requireCraftsman();
  if (!context) return <Missing />;
  const { craftsman } = context;
  const bookings = await getCraftsmanBookings(craftsman.id);

  const items = bookings
    .filter((b) => b.bookingAt)
    .map((b) => {
      const [date, time] = b.bookingAt.split(" ");
      return { id: b.id, date, time: time ?? "", title: b.title, code: b.trackingCode, customer: b.customerName };
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">التقويم والمواعيد</h1>
        <p className="mt-2 text-ink-2">
          الحجوزات المؤكدة من العملاء اللي قبلوا عروضك، وإجازاتك بتظهر للعملاء في ملفك.
        </p>
      </div>

      <CalendarGrid bookings={items} holidays={craftsman.holidays ?? []} />

      <div className="card p-6">
        <h2 className="text-xl">المواعيد القادمة ({items.length})</h2>
        <ul className="mt-4 space-y-3">
          {items.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand-2 p-4">
              <div>
                <p className="font-semibold">{b.title}</p>
                <p className="text-xs text-ink-3">
                  {b.customer} • <span dir="ltr">{b.code}</span>
                </p>
              </div>
              <span className="chip border-olive/40 bg-olive/10 text-olive" dir="ltr">
                {b.date} {b.time}
              </span>
            </li>
          ))}
          {!items.length ? (
            <li className="text-sm text-ink-3">لسه مفيش مواعيد محجوزة — لما عميل يقبل عرضك ويختار موعد هيظهر هنا.</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------ analytics (admin) ------------------------------ */

async function AnalyticsSection() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/dashboard");
  const a = await getAdminAnalytics();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">تحليلات المنصة</h1>
        <p className="mt-2 text-ink-2">
          توزيع الحرفيين، أكثر التخصصات طلباً، المناطق المحتاجة، معدلات الإتمام والاستجابة،
          والإيرادات.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "معدل إتمام الطلبات", value: `${a.completionRate}%` },
          { label: "متوسط استجابة الحرفيين", value: `${a.avgResponseMinutes} دقيقة` },
          { label: "نقرات الإعلانات", value: a.adClicks },
          { label: "إعلانات نشطة", value: a.activeAds },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <p className="stat-num text-3xl text-clay">{k.value}</p>
            <p className="mt-1 text-xs text-ink-3">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-xl">خريطة توزيع الحرفيين</h2>
          <div className="mt-4">
            <EgyptMap mode="distribution" dots={a.distribution.map((d) => ({ city: d.city, lat: d.lat, lng: d.lng, count: d.count }))} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-xl">أكثر التخصصات طلباً</h2>
            <ul className="mt-4 space-y-2">
              {a.topSpecialties.map((s) => (
                <li key={s.craft} className="flex items-center justify-between text-sm">
                  <span>{s.craft}</span>
                  <span className="font-bold text-clay">{s.requests} طلب</span>
                </li>
              ))}
              {!a.topSpecialties.length ? <li className="text-sm text-ink-3">مفيش طلبات لسه.</li> : null}
            </ul>
          </div>
          <div className="card p-6">
            <h2 className="text-xl">مناطق محتاجة حرفيين أكتر</h2>
            <ul className="mt-4 space-y-2">
              {a.demandGaps.slice(0, 6).map((g) => (
                <li key={g.city} className="flex items-center justify-between text-sm">
                  <span>{g.city}</span>
                  <span className="text-xs text-ink-3">
                    {g.requests} طلب مقابل {g.craftsmen} حرفي
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-xl">تقارير الإيرادات والاشتراكات</h2>
          <table className="mt-4 w-full text-right text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-xs text-ink-3">
                <th className="p-2">فئة الباقة</th>
                <th className="p-2">اشتراكات نشطة</th>
                <th className="p-2">إيراد شهري تقديري</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {a.revenue.map((r) => (
                <tr key={r.category}>
                  <td className="p-2">{r.category}</td>
                  <td className="p-2">{r.subs}</td>
                  <td className="p-2 font-bold text-clay">{r.revenue.toLocaleString("ar-EG")} ج.م</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card p-6">
          <h2 className="text-xl">تقييمات مشبوهة للمراجعة</h2>
          <ul className="mt-4 space-y-2">
            {a.suspiciousAuthors.map((s) => (
              <li key={s.author} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  {s.author} <span className="text-xs text-ink-3">({s.count} تقييمات بنفس الاسم)</span>
                </span>
                <form action={hideSuspiciousReviewsAction}>
                  <input type="hidden" name="author" value={s.author} />
                  <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs text-clay">
                    إخفاء تقييماته
                  </button>
                </form>
              </li>
            ))}
            {!a.suspiciousAuthors.length ? (
              <li className="text-sm text-ink-3">مفيش أنماط مشبوهة حالياً.</li>
            ) : null}
          </ul>
        </div>
      </div>
    </div>
  );
}
