import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import {
  getAdminOverviewStats,
  getCraftsmanAnalytics,
  getCraftsmanByUserId,
  getCraftsmanGallery,
  getCraftsmanReviews,
  getCraftsmanServices,
  getLeads,
} from "@/lib/data";
import { getAccess } from "@/lib/guard";
import { PERMISSION_LABELS } from "@/lib/permissions";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const access = await getAccess();
  if (!access) redirect("/login");
  const role = access.role;
  if (role === "customer") redirect("/account");

  const denied = sp.denied === "1";
  // Admin screens are for the platform team only — never for a craftsman's own team members.
  const isAdmin = access.scope === "platform";
  const craftsman =
    access.scope === "workspace" && !access.isWorkspaceStaff
      ? await getCraftsmanByUserId(access.workspaceUserId)
      : null;

  if (!isAdmin && !craftsman) {
    const staffRow = access.staffRow;
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl">لوحة الطاقم</h1>
          <p className="mt-2 text-ink-2">
            أنت مسجّل كعضو في طاقم {staffRow ? "العمل" : "حِرفتي"}. صلاحياتك
            محدّدة من المالك في أي وقت.
          </p>
        </div>
        <div className="card p-6">
          <p className="text-sm text-ink-3">صلاحياتك الحالية</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...access.permissions].map((permission) => (
              <span key={permission} className="chip">
                <Icon
                  name="check"
                  className="size-3.5 text-clay"
                  strokeWidth={2.6}
                />
                {PERMISSION_LABELS[permission] ?? permission}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isAdmin && role !== "owner") {
    const member = access.staffRow;
    const links = [
      {
        key: "accounts.activate",
        href: "activations",
        title: "مراجعة وتفعيل حسابات الحرفيين",
      },
      { key: "craftsmen.manage", href: "craftsmen", title: "إدارة الحرفيين" },
      { key: "reviews.moderate", href: "reviews", title: "مراجعة التقييمات" },
      { key: "requests.manage", href: "requests", title: "إدارة الطلبات" },
      { key: "reports.manage", href: "reports", title: "مراجعة البلاغات" },
      {
        key: "verifications.manage",
        href: "verifications",
        title: "مراجعة طلبات التوثيق",
      },
      { key: "users.manage", href: "users", title: "إدارة المستخدمين" },
      { key: "security.view", href: "security", title: "سجل الأمان" },
      { key: "payments.manage", href: "payments", title: "مراجعة المدفوعات" },
    ];
    return (
      <section className="space-y-5">
        <h1 className="text-3xl">مساحة فريق المراجعة</h1>
        <p className="text-ink-3">
          أهلاً {user.name}. هنا الأقسام اللي أتاحها لك مالك المنصة.
        </p>
        {denied && (
          <p className="rounded-xl bg-clay/10 p-4 text-sm text-clay">
            لا تملك صلاحية الوصول لهذا القسم.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {links
            .filter((l) => Array.isArray(member?.permissions) && member.permissions.includes(l.key))
            .map((l) => (
              <Link
                key={l.key}
                className="card p-5"
                href={`/dashboard/${l.href}`}
              >
                {l.title} <Icon name="arrowLeft" className="inline size-3.5" />
              </Link>
            ))}
        </div>
        {!(Array.isArray(member?.permissions) && member.permissions.length) && (
          <p className="card p-5">
            لا توجد صلاحيات نشطة. تواصل مع مالك المنصة.
          </p>
        )}
      </section>
    );
  }
  if (isAdmin) {
    const stats = await getAdminOverviewStats();
    const cards = [
      {
        icon: "tools",
        label: "حرفيون وشركات",
        value: stats.craftsmen,
        href: "/dashboard/craftsmen",
      },
      {
        icon: "users",
        label: "عملاء مسجّلون",
        value: stats.customers,
        href: "/dashboard/users",
      },
      {
        icon: "briefcase",
        label: "طلبات السوق",
        value: stats.requests,
        href: "/dashboard/requests",
      },
      {
        icon: "chat",
        label: "طلبات مباشرة",
        value: stats.leads,
        href: "/dashboard/requests",
      },
      {
        icon: "crown",
        label: "اشتراكات شهرية (تقديري)",
        value: `${stats.monthlyRevenue.toLocaleString("ar-EG-u-nu-latn")} ج.م`,
        href: "/dashboard/plans",
      },
      {
        icon: "clock",
        label: "حرفيون بانتظار التفعيل",
        value: stats.pendingCraftsmen,
        href: "/dashboard/activations",
      },
      {
        icon: "shield",
        label: "توثيقات قيد المراجعة",
        value: stats.pendingVerifications,
        href: "/dashboard/verifications",
      },
      {
        icon: "flag",
        label: "بلاغات مفتوحة",
        value: stats.openReports,
        href: "/dashboard/reports",
      },
      {
        icon: "tag",
        label: "إعلانات نشطة",
        value: stats.activeAds,
        href: "/dashboard/ads",
      },
    ];

    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl">لوحة إدارة المنصة</h1>
            <p className="mt-2 text-ink-2">
              تحكم كامل في الحرفيين، العملاء، طلبات التوثيق، البلاغات،
              الإعلانات، الباقات، والتخصصات.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/verifications"
              className="btn btn-clay text-sm"
            >
              <Icon name="shield" className="size-4" />
              طلبات التوثيق ({stats.pendingVerifications})
            </Link>
            <Link href="/dashboard/reports" className="btn btn-outline text-sm">
              <Icon name="flag" className="size-4" />
              البلاغات ({stats.openReports})
            </Link>
          </div>
        </div>

        {stats.pendingCraftsmen > 0 ? (
          <Link
            href="/dashboard/activations"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-4"
          >
            <span className="flex items-center gap-3 font-semibold">
              <Icon name="bell" className="size-5 text-[#9a6715]" />
              في {stats.pendingCraftsmen} حساب حرفي جديد بانتظار المراجعة
              والتفعيل
            </span>
            <span className="btn btn-clay px-4 py-2 text-xs">
              راجع وفعّل دلوقتي
            </span>
          </Link>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="card card-hover p-5"
            >
              <Icon name={card.icon} className="size-5 text-clay" />
              <p className="stat-num mt-3 text-3xl">{card.value}</p>
              <p className="mt-1 text-xs text-ink-3">{card.label}</p>
            </Link>
          ))}
        </div>

        <div className="card p-6">
          <h2 className="text-xl">أقسام الإدارة السريعة</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                href: "/dashboard/craftsmen",
                icon: "tools",
                title: "الحرفيون والشركات",
                text: "توثيق، تمييز في النتائج، وتعيين باقة",
              },
              {
                href: "/dashboard/users",
                icon: "ban",
                title: "العملاء والحظر",
                text: "إدارة الحسابات وحظر المخالفين",
              },
              {
                href: "/dashboard/taxonomy",
                icon: "pin",
                title: "التخصصات والمحافظات",
                text: "إضافة وتعديل الحرف والمحافظات والمناطق",
              },
              {
                href: "/dashboard/ads",
                icon: "megaphone",
                title: "إعلانات المحلات والشركات",
                text: "إدارة الإعلانات ومتابعة النقرات",
              },
              {
                href: "/dashboard/plans",
                icon: "crown",
                title: "الباقات والاشتراكات",
                text: "باقات الحرفيين، الظهور المميز، والشركات",
              },
              {
                href: "/dashboard/settings",
                icon: "gear",
                title: "إعدادات الموقع",
                text: "الهوية، الألوان، النصوص، والتواصل",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-2xl border border-ink/10 p-4 transition-colors hover:border-clay"
              >
                <Icon name={item.icon} className="size-5 text-clay" />
                <p className="mt-2 font-semibold">{item.title}</p>
                <p className="text-xs text-ink-3">{item.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const [leads, services, reviews, galleryItems, analytics] = await Promise.all(
    [
      getLeads(craftsman!.id),
      getCraftsmanServices(craftsman!.id),
      getCraftsmanReviews(craftsman!.id),
      getCraftsmanGallery(craftsman!.id),
      getCraftsmanAnalytics(craftsman!.id),
    ],
  );

  const newLeads = leads.filter((lead) => lead.status === "new");
  const completeness = [
    { label: "الصورة الشخصية", done: Boolean(craftsman!.avatarUrl) },
    { label: "وصف تفصيلي للحرفة", done: craftsman!.description.length > 30 },
    { label: "معرض صور أو فيديو", done: galleryItems.length > 0 },
    { label: "خدمات بأسعار واضحة", done: services.length > 0 },
    { label: "توثيق الحساب", done: craftsman!.verified },
    { label: "تقييمات العملاء", done: reviews.length > 0 },
  ];
  const percent = Math.round(
    (completeness.filter((c) => c.done).length / completeness.length) * 100,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">نظرة عامة وإحصائياتك</h1>
          <p className="mt-2 text-ink-2">
            {sp.welcome
              ? "أهلاً بيك على حِرفتي! خلّينا نكمّل ملفك."
              : "ملخص أداء ملفك وطلبات العملاء."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/market" className="btn btn-clay text-sm">
            <Icon name="megaphone" className="size-4" />
            تصفح طلبات السوق وقدّم عرض
          </Link>
          <Link
            href={`/craftsmen/${craftsman!.slug}`}
            className="btn btn-outline text-sm"
          >
            <Icon name="eye" className="size-4" />
            ملفي العام
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: "eye",
            label: "مشاهدات الملف",
            value: craftsman!.views,
            href: "/dashboard/card",
          },
          {
            icon: "chat",
            label: "طلبات مباشرة جديدة",
            value: newLeads.length,
            href: "/dashboard/leads",
          },
          {
            icon: "megaphone",
            label: "عروض مقبولة / مقدمة",
            value: `${analytics.quotesAccepted} / ${analytics.quotesTotal}`,
            href: "/dashboard/market",
          },
          {
            icon: "heart",
            label: "حفظ في مفضلة العملاء",
            value: analytics.favorites,
            href: "/dashboard/profile",
          },
        ].map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="card card-hover p-5"
          >
            <Icon name={card.icon} className="size-5 text-clay" />
            <p className="stat-num mt-3 text-3xl">{card.value}</p>
            <p className="text-xs text-ink-3">{card.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">اكتمال ملفك</h2>
            <span className="font-display text-2xl text-clay">{percent}%</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-sand-2">
            <div
              className="h-full rounded-full bg-clay transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <ul className="mt-5 space-y-2.5">
            {completeness.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-sm">
                <Icon
                  name={item.done ? "check" : "close"}
                  className={`size-4 ${item.done ? "text-olive" : "text-ink/25"}`}
                  strokeWidth={2.4}
                />
                <span className={item.done ? "text-ink-2" : "text-ink-3"}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">آخر الطلبات المباشرة</h2>
            <Link
              href="/dashboard/leads"
              className="text-sm font-semibold text-clay"
            >
              كل الطلبات
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {leads.slice(0, 4).map((lead) => (
              <li
                key={lead.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-sand-2 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{lead.name}</p>
                  <p className="truncate text-xs text-ink-3" dir="ltr">
                    {lead.phone}
                  </p>
                </div>
                <span
                  className={`chip shrink-0 text-micro ${
                    lead.status === "new"
                      ? "border-clay/40 bg-clay/10 text-clay"
                      : lead.status === "done"
                        ? "border-olive/40 bg-olive/10 text-olive"
                        : ""
                  }`}
                >
                  {lead.status === "new"
                    ? "جديد"
                    : lead.status === "contacted"
                      ? "تم التواصل"
                      : "مكتمل"}
                </span>
              </li>
            ))}
            {!leads.length ? (
              <li className="rounded-xl border border-dashed border-ink/15 p-6 text-center text-sm text-ink-3">
                لسه مفيش طلبات مباشرة. ادخل سوق الطلبات وقدّم عروض أسعار
                للعملاء!
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </div>
  );
}
