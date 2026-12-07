import { redirect } from "next/navigation";
import { revokeOtherSessionsAction } from "@/app/actions/payments";
import { PasswordForm } from "@/components/dashboard/password-form";
import { SectionSlider, type SlideMeta } from "@/components/dashboard/section-slider";
import { TamperPanel } from "@/components/dashboard/tamper-panel";
import { Icon } from "@/components/icons";
import { ConfirmAction } from "@/components/confirm-action";
import { getSecurityEvents, getAuditLogs, securityOverview } from "@/lib/audit";
import { currentSessionToken, listSessions } from "@/lib/auth";
import { canAccess } from "@/lib/guard";
import { recentSecuritySummary } from "@/lib/rate-limit";
import { databaseHealth } from "@/lib/monitoring";
import { TAMPER_STRIKE_LIMIT, TAMPER_WINDOW_MINUTES, tamperOverview } from "@/lib/tamper";
import { timeAgo } from "@/lib/utils";

/** Phones get a swipeable deck; desktop keeps the original stacked/2-column layout. */
const SLIDES: SlideMeta[] = [
  { title: "نظرة أمنية", icon: "chart", span: true },
  { title: "الأحداث الأمنية", icon: "shield" },
  { title: "الجلسة وكلمة السر", icon: "lock" },
  { title: "سجل العمليات", icon: "grid", span: true },
  { title: "الحماية من التلاعب", icon: "flag", span: true },
];

const SEVERITY_STYLE: Record<string, string> = {
  info: "border-ink/15 text-ink-2",
  warning: "border-gold text-[#8a6412] bg-gold/10",
  critical: "border-clay text-clay bg-clay/10",
};

const TYPE_LABEL: Record<string, string> = {
  "auth.failed": "محاولة دخول فاشلة",
  "auth.locked": "حظر محاولات",
  "auth.success": "دخول ناجح",
  ratelimit: "تجاوز حد الطلبات",
  "request.denied": "طلب مرفوض",
  "upload.rejected": "رفع ملف مرفوض",
  "api.error": "خطأ في الخدمة",
  "db.slow": "استعلام بطيء",
  "admin.action": "عملية إدارية",
  "payment.submitted": "طلب دفع جديد",
  "payment.review": "مراجعة دفع",
  "password.reset": "تغيير كلمة سر",
};

export async function SecuritySection() {
  const allowed = await canAccess("security.view");
  if (!allowed.allowed) redirect("/dashboard?denied=1");

  const [events, logs, overview, loginSummary, sessions, token, dbHealth, tamper] = await Promise.all([
    getSecurityEvents(30),
    getAuditLogs(20),
    securityOverview(),
    recentSecuritySummary(),
    listSessions(allowed.access!.user.id),
    currentSessionToken(),
    databaseHealth(),
    tamperOverview(25),
  ]);

  const stats = [
    { label: "أحداث 24 ساعة", value: overview.total, icon: "shield" },
    { label: "دخول فاشل", value: loginSummary.failures, icon: "lock" },
    { label: "طلبات مرفوضة", value: overview.denied, icon: "ban" },
    { label: "ملفات مرفوضة", value: overview.rejectedUploads, icon: "image" },
  ];

  return (
    <div className="min-w-0 space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl">الأمان والسجل</h1>
        <p className="mt-2 text-ink-2">مراقبة محاولات الدخول والطلبات المرفوضة والعمليات الإدارية.</p>
        <p className="mt-1 text-xs text-ink-3 lg:hidden">على الهاتف: اسحب الشرائح يمين وشمال أو اختار القسم من الأعلى.</p>
      </div>

      <SectionSlider
        slides={SLIDES}
        trackClassName="lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start lg:gap-4"
      >
        <div className="min-w-0 space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex min-w-0 items-center gap-2.5 p-3 sm:gap-3 sm:p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-sand sm:size-10">
              <Icon name={stat.icon} className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs text-ink-3">{stat.label}</p>
              <p className="stat-num text-2xl">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="card min-w-0 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Icon name="chart" className="size-5 shrink-0 text-clay" />
          استهلاك قاعدة البيانات
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 [&>div]:min-w-0">
          <div>
            <p className="text-xs text-ink-3">حجم البيانات</p>
            <p className="font-semibold">{dbHealth.sizeMb} MB</p>
          </div>
          <div>
            <p className="text-xs text-ink-3">الاتصالات</p>
            <p className="font-semibold">
              {dbHealth.connections} / {dbHealth.maxConnections || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-3">اتصالات التطبيق</p>
            <p className="font-semibold">
              {dbHealth.poolTotal} (خامل {dbHealth.poolIdle})
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-3">أطول استعلام</p>
            <p className="font-semibold">{dbHealth.longestSeconds} ث</p>
          </div>
        </div>
        {dbHealth.poolWaiting > 0 ? (
          <p className="mt-2 text-xs text-[#8a6412]">في {dbHealth.poolWaiting} طلب مستني اتصال — راجع الحمل.</p>
        ) : null}
      </section>

      {overview.critical > 0 ? (
        <div className="rounded-2xl border border-clay/40 bg-clay/10 p-4 text-sm text-clay">
          يوجد {overview.critical} حدث حرج خلال آخر 24 ساعة — راجع شريحة «الأحداث الأمنية».
        </div>
      ) : null}
        </div>

        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">آخر الأحداث الأمنية</h2>
            <span className="chip text-micro">{events.length}</span>
          </header>
          <ul className="divide-y divide-ink/10">
            {events.map((event) => (
              <li key={event.id} className="flex items-start justify-between gap-3 p-3 text-sm sm:p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold [overflow-wrap:anywhere]">{TYPE_LABEL[event.type] ?? event.type}</p>
                  <p className="text-xs leading-5 text-ink-3 [overflow-wrap:anywhere]">
                    {event.message || "—"} {event.path ? `• ${event.path}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-end">
                  <span className={`chip text-micro ${SEVERITY_STYLE[event.severity] ?? ""}`}>
                    {event.severity === "critical" ? "حرج" : event.severity === "warning" ? "تحذير" : "معلومة"}
                  </span>
                  <p className="mt-1 text-xs text-ink-3">{timeAgo(event.createdAt)}</p>
                </div>
              </li>
            ))}
            {!events.length ? <li className="p-4 text-sm text-ink-3">لا توجد أحداث مسجّلة بعد.</li> : null}
          </ul>
        </section>

        <div className="min-w-0 space-y-4">
          <section className="card min-w-0 p-4 sm:p-5">
            <h2 className="text-lg font-bold">جلستي النشطة</h2>
            <p className="mt-1 text-xs leading-5 text-ink-3">مسموح بجلسة واحدة لكل حساب — الدخول من جهاز جديد يسجّل خروج الجهاز القديم تلقائياً ويحذف جلسته.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {sessions.map((session) => (
                <li key={session.id} className="min-w-0 rounded-xl border border-ink/10 p-3">
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="min-w-0 truncate font-medium" dir="ltr">{session.ip || "جهاز غير معروف"}</span>
                    {session.id === token ? (
                      <span className="chip shrink-0 text-micro border-olive text-olive">هذا الجهاز</span>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-xs text-ink-3" dir="ltr">
                    {session.userAgent || "—"}
                  </p>
                  <p className="text-xs text-ink-3">آخر نشاط {timeAgo(session.lastSeenAt)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <ConfirmAction
                action={revokeOtherSessionsAction}
                title="تسجيل الخروج من كل الأجهزة التانية؟"
                description="الجهاز ده هيفضل داخل، وأي جهاز تاني هيخرج فوراً."
                confirmLabel="خروج من الأجهزة التانية"
                label="تسجيل الخروج من الأجهزة الأخرى"
                icon="logout"
                tone="neutral"
                busyLabel="جاري تسجيل الخروج من الأجهزة…"
                triggerClassName="btn btn-outline w-full justify-center text-xs"
              />
            </div>
          </section>

          <section className="card min-w-0 p-4 sm:p-5">
            <h2 className="text-lg font-bold">كلمة السر</h2>
            <p className="mt-1 text-xs text-ink-3">تغيير كلمة السر يسجّل الخروج من الأجهزة الأخرى.</p>
            <div className="mt-3">
              <PasswordForm />
            </div>
          </section>
        </div>

      <section className="card min-w-0 overflow-hidden">
        <header className="border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">سجل العمليات الإدارية</h2>
        </header>
        <ul className="divide-y divide-ink/10">
          {logs.map(({ log, actorName }) => (
            <li key={log.id} className="flex items-start justify-between gap-3 p-3 text-sm sm:p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold [overflow-wrap:anywhere]">{log.action}</p>
                <p className="text-xs leading-5 text-ink-3 [overflow-wrap:anywhere]">
                  {actorName ?? "مستخدم محذوف"} • {log.actorRole}
                  {log.targetType ? ` • ${log.targetType} #${log.targetId}` : ""}
                </p>
              </div>
              <span className="shrink-0 text-xs text-ink-3">{timeAgo(log.createdAt)}</span>
            </li>
          ))}
          {!logs.length ? <li className="p-4 text-sm text-ink-3">لا توجد عمليات إدارية بعد.</li> : null}
        </ul>
      </section>
        {/* 5 — anti-tampering: strikes, auto-suspensions and reinstatement */}
        <TamperPanel
          events={tamper.events.map((event) => ({
            id: event.id,
            path: event.path,
            message: event.message,
            severity: event.severity,
            createdAt: event.createdAt.toISOString(),
            name: event.name,
            email: event.email,
            role: event.role,
          }))}
          suspended={tamper.suspended}
          canReinstate={allowed.access!.permissions.has("users.manage")}
          policy={{ strikes: TAMPER_STRIKE_LIMIT, windowMinutes: TAMPER_WINDOW_MINUTES }}
        />
      </SectionSlider>
    </div>
  );
}
