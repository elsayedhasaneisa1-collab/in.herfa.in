import { redirect } from "next/navigation";
import { revokeOtherSessionsAction } from "@/app/actions/payments";
import { PasswordForm } from "@/components/dashboard/password-form";
import { Icon } from "@/components/icons";
import { getSecurityEvents, getAuditLogs, securityOverview } from "@/lib/audit";
import { currentSessionToken, listSessions } from "@/lib/auth";
import { canAccess } from "@/lib/guard";
import { recentSecuritySummary } from "@/lib/rate-limit";
import { databaseHealth } from "@/lib/monitoring";
import { timeAgo } from "@/lib/utils";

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

  const [events, logs, overview, loginSummary, sessions, token, dbHealth] = await Promise.all([
    getSecurityEvents(30),
    getAuditLogs(20),
    securityOverview(),
    recentSecuritySummary(),
    listSessions(allowed.access!.user.id),
    currentSessionToken(),
    databaseHealth(),
  ]);

  const stats = [
    { label: "أحداث 24 ساعة", value: overview.total, icon: "shield" },
    { label: "دخول فاشل", value: loginSummary.failures, icon: "lock" },
    { label: "طلبات مرفوضة", value: overview.denied, icon: "ban" },
    { label: "ملفات مرفوضة", value: overview.rejectedUploads, icon: "image" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">الأمان والسجل</h1>
        <p className="mt-2 text-ink-2">مراقبة محاولات الدخول والطلبات المرفوضة والعمليات الإدارية.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-ink text-sand">
              <Icon name={stat.icon} className="size-5" />
            </span>
            <div>
              <p className="text-xs text-ink-3">{stat.label}</p>
              <p className="stat-num text-2xl">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Icon name="chart" className="size-5 text-clay" />
          استهلاك قاعدة البيانات
        </h2>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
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
          يوجد {overview.critical} حدث حرج خلال آخر 24 ساعة — راجع السجل بالأسفل.
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">آخر الأحداث الأمنية</h2>
            <span className="chip text-[10px]">{events.length}</span>
          </header>
          <ul className="divide-y divide-ink/10">
            {events.map((event) => (
              <li key={event.id} className="flex flex-wrap items-start justify-between gap-2 p-4 text-sm">
                <div>
                  <p className="font-semibold">{TYPE_LABEL[event.type] ?? event.type}</p>
                  <p className="text-xs text-ink-3">
                    {event.message || "—"} {event.path ? `• ${event.path}` : ""}
                  </p>
                </div>
                <div className="text-end">
                  <span className={`chip text-[10px] ${SEVERITY_STYLE[event.severity] ?? ""}`}>
                    {event.severity === "critical" ? "حرج" : event.severity === "warning" ? "تحذير" : "معلومة"}
                  </span>
                  <p className="mt-1 text-[11px] text-ink-3">{timeAgo(event.createdAt)}</p>
                </div>
              </li>
            ))}
            {!events.length ? <li className="p-4 text-sm text-ink-3">لا توجد أحداث مسجّلة بعد.</li> : null}
          </ul>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="text-lg font-bold">جلساتي النشطة</h2>
            <p className="mt-1 text-xs text-ink-3">أي جهاز داخل عليه بحسابك هيظهر هنا.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {sessions.map((session) => (
                <li key={session.id} className="rounded-xl border border-ink/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{session.ip || "جهاز غير معروف"}</span>
                    {session.id === token ? (
                      <span className="chip text-[10px] border-olive text-olive">هذا الجهاز</span>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-[11px] text-ink-3" dir="ltr">
                    {session.userAgent || "—"}
                  </p>
                  <p className="text-[11px] text-ink-3">آخر نشاط {timeAgo(session.lastSeenAt)}</p>
                </li>
              ))}
            </ul>
            <form action={revokeOtherSessionsAction} className="mt-3">
              <button type="submit" className="btn btn-outline w-full justify-center text-xs">
                <Icon name="logout" className="size-4" />
                تسجيل الخروج من الأجهزة الأخرى
              </button>
            </form>
          </section>

          <section className="card p-5">
            <h2 className="text-lg font-bold">كلمة السر</h2>
            <p className="mt-1 text-xs text-ink-3">تغيير كلمة السر يسجّل الخروج من الأجهزة الأخرى.</p>
            <div className="mt-3">
              <PasswordForm />
            </div>
          </section>
        </div>
      </div>

      <section className="card overflow-hidden">
        <header className="border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">سجل العمليات الإدارية</h2>
        </header>
        <ul className="divide-y divide-ink/10">
          {logs.map(({ log, actorName }) => (
            <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div>
                <p className="font-semibold">{log.action}</p>
                <p className="text-xs text-ink-3">
                  {actorName ?? "مستخدم محذوف"} • {log.actorRole}
                  {log.targetType ? ` • ${log.targetType} #${log.targetId}` : ""}
                </p>
              </div>
              <span className="text-[11px] text-ink-3">{timeAgo(log.createdAt)}</span>
            </li>
          ))}
          {!logs.length ? <li className="p-4 text-sm text-ink-3">لا توجد عمليات إدارية بعد.</li> : null}
        </ul>
      </section>
    </div>
  );
}
