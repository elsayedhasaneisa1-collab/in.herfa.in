import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { logoutAction } from "@/app/actions/auth";
import { ConfirmAction } from "@/components/confirm-action";
import { CopyProfileLink } from "@/components/copy-link";
import { Icon, Logo } from "@/components/icons";
import { NotificationBell } from "@/components/notification-bell";
import { resubmitCraftsmanReviewAction } from "@/app/actions/dashboard";
import { AccountStatusRefresh } from "@/components/account-status-refresh";
import { ThemeToggle } from "@/components/theme-toggle";
import { DeveloperCredit } from "@/components/developer-credit";
import { currentSessionToken, getCurrentUser, sessionLookupFailed } from "@/lib/auth";
import { pushSyncKey } from "@/lib/push";
import { badgeLabel, pendingCountsFor } from "@/lib/pending-counts";
import { isIpBlocked, registerTamper } from "@/lib/tamper";
import { clientIpFromHeaders } from "@/lib/security";
import { logSecurityEvent } from "@/lib/audit";
import {
  getCraftsmanByUserId,
  getUnreadNotificationsCount,
  getUserNotifications,
} from "@/lib/data";
import { getAccess } from "@/lib/guard";
import {
  normalizeRole,
  PLATFORM_ONLY_KEYS,
  resolvePermissions,
  type PermissionKey,
} from "@/lib/permissions";
import { cachedSettings } from "@/lib/cache";
import { paymentsAwaitingReview } from "@/lib/payments";

const NAV: Array<{
  href: string;
  label: string;
  icon: string;
  permission?: PermissionKey;
  /** key into pendingCountsFor() — renders 1, 2, 3 … next to the item */
  badge?: string;
}> = [
  { href: "/dashboard", label: "نظرة عامة", icon: "chart" },
  {
    href: "/dashboard/profile",
    label: "ملفي والمعرض والموقع",
    icon: "idcard",
    permission: "profile.edit",
  },
  {
    href: "/dashboard/calendar",
    label: "التقويم والمواعيد",
    icon: "calendar",
    permission: "profile.edit",
  },
  {
    href: "/dashboard/market",
    label: "سوق الطلبات والعروض",
    icon: "megaphone",
    permission: "quotes.manage",
  },
  {
    href: "/dashboard/card",
    label: "بطاقتي",
    icon: "palette",
    permission: "card.edit",
  },
  {
    href: "/dashboard/leads",
    label: "الطلبات المباشرة",
    icon: "chat",
    permission: "leads.view",
    badge: "leads",
  },
  {
    href: "/dashboard/reviews",
    label: "التقييمات",
    icon: "star",
    permission: "reviews.reply",
    badge: "reviews",
  },
  {
    href: "/dashboard/team",
    label: "الفريق وأكواد الدعوة",
    icon: "users",
    permission: "team.view",
  },
  {
    href: "/dashboard/subscription",
    label: "الاشتراك",
    icon: "crown",
    permission: "subscription.manage",
  },
  {
    href: "/dashboard/activations",
    label: "تفعيل الحسابات",
    icon: "clock",
    permission: "accounts.activate",
    badge: "activations",
  },
  {
    href: "/dashboard/craftsmen",
    label: "إدارة الحرفيين",
    icon: "tools",
    permission: "craftsmen.manage",
  },
  {
    href: "/dashboard/users",
    label: "العملاء والحظر",
    icon: "users",
    permission: "users.manage",
  },
  {
    href: "/dashboard/verifications",
    label: "طلبات التوثيق",
    icon: "shield",
    permission: "verifications.manage",
    badge: "verifications",
  },
  {
    href: "/dashboard/requests",
    label: "طلبات السوق",
    icon: "briefcase",
    permission: "requests.manage",
    badge: "requests",
  },
  {
    href: "/dashboard/taxonomy",
    label: "التخصصات والمحافظات",
    icon: "pin",
    permission: "taxonomy.manage",
  },
  {
    href: "/dashboard/ads",
    label: "الإعلانات",
    icon: "tag",
    permission: "ads.manage",
  },
  {
    href: "/dashboard/plans",
    label: "الباقات والاشتراكات",
    icon: "crown",
    permission: "plans.manage",
  },
  {
    href: "/dashboard/reports",
    label: "البلاغات والحماية",
    icon: "flag",
    permission: "reports.manage",
    badge: "reports",
  },
  {
    href: "/dashboard/store",
    label: "المتجر والوظائف",
    icon: "tag",
    permission: "reports.manage",
  },
  {
    href: "/dashboard/complaints",
    label: "الشكاوى والاقتراحات",
    icon: "chat",
    permission: "reports.manage",
  },
  {
    href: "/dashboard/discounts",
    label: "أكواد الخصم",
    icon: "wallet",
    permission: "payments.manage",
  },
  {
    href: "/dashboard/analytics",
    label: "تحليلات المنصة",
    icon: "chart",
    permission: "analytics.view",
  },
  {
    href: "/dashboard/payments",
    label: "مراجعة المدفوعات",
    icon: "wallet",
    permission: "payments.manage",
    badge: "payments",
  },
  {
    href: "/dashboard/payment-methods",
    label: "وسائل الدفع",
    icon: "building",
    permission: "payment_methods.manage",
  },
  {
    href: "/dashboard/crm",
    label: "دفتر العملاء",
    icon: "users",
    permission: "profile.edit",
  },
  {
    href: "/dashboard/inventory",
    label: "الحسابات والمخزون",
    icon: "wallet",
    permission: "profile.edit",
  },
  {
    href: "/dashboard/academy",
    label: "أكاديمية حِرفتي",
    icon: "book",
  },
  {
    href: "/dashboard/achievements",
    label: "الأوسمة والأداء",
    icon: "medal",
    permission: "profile.edit",
  },
  {
    href: "/dashboard/referrals",
    label: "الإحالات",
    icon: "share",
  },
  {
    href: "/dashboard/ambassadors",
    label: "السفراء والمكافآت",
    icon: "crown",
    permission: "users.manage",
  },
  {
    href: "/dashboard/security",
    label: "الأمان والسجل",
    icon: "shield",
    permission: "security.view",
  },
  {
    href: "/dashboard/admins",
    label: "المدراء والصلاحيات",
    icon: "users",
    permission: "admins.manage",
  },
  {
    href: "/dashboard/settings",
    label: "إعدادات الموقع",
    icon: "gear",
    permission: "settings.manage",
  },
  {
    href: "/dashboard/footer",
    label: "الفوتر والتواصل (للمالك)",
    icon: "gear",
    permission: "footer.manage",
  },
];

const ADMIN_ONLY_KEYS: PermissionKey[] = PLATFORM_ONLY_KEYS;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user && sessionLookupFailed()) {
    // database briefly unreachable — keep the session, offer a retry instead of a fake logout
    return (
      <div className="grid min-h-screen place-items-center bg-sand-2 px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <h1 className="text-2xl">الاتصال بطيء شوية</h1>
          <p className="mt-3 leading-8 text-ink-2">جلستك سليمة ومحدش سجّل خروجك. اضغط إعادة المحاولة بعد ثواني.</p>
          <a href="" className="btn btn-primary mt-6">إعادة المحاولة</a>
        </div>
      </div>
    );
  }
  const headerList = await headers();
  const requestedPath = headerList.get("x-hirfa-path") || "/dashboard";
  /**
   * Platform-team paths. Nobody outside the team has any business here, so a guest or a
   * visitor account reaching for them is tampering — two attempts suspend the account
   * (or block the guest IP) and the administration is notified.
   */
  const PLATFORM_PATHS = [
    "security", "admins", "users", "settings", "footer", "payment-methods", "plans",
    "taxonomy", "ads", "reports", "craftsmen", "activations", "verifications",
    "requests", "payments", "analytics",
  ];
  const segment = requestedPath.replace(/^\/dashboard\/?/, "").split("/")[0];

  if (!user) {
    const guestIp = clientIpFromHeaders(headerList);
    if (isIpBlocked(guestIp)) {
      await logSecurityEvent({
        type: "ratelimit",
        severity: "warning",
        path: requestedPath,
        message: "blocked guest ip reached the dashboard again",
        ip: guestIp,
      });
      return (
        <div className="grid min-h-screen place-items-center bg-sand-2 px-4">
          <div className="card w-full max-w-md p-8 text-center">
            <h1 className="text-2xl">محاولات كتير على مسارات الإدارة</h1>
            <p className="mt-3 leading-8 text-ink-2">
              العنوان ده محظور مؤقتاً (٣٠ دقيقة) بسبب محاولات وصول لمسارات مش مصرّح بيها.
              لو ده حصل بالغلط، سجّل دخولك من الصفحة الرئيسية.
            </p>
            <Link href="/login" className="btn btn-primary mt-6">تسجيل الدخول</Link>
          </div>
        </div>
      );
    }
    if (PLATFORM_PATHS.includes(segment)) {
      await registerTamper({
        kind: "route.denied",
        path: requestedPath,
        detail: "guest reached for a platform-team path",
        ip: guestIp,
      });
    }
    redirect("/login");
  }
  if (normalizeRole(user.role) === "customer") {
    // A visitor account never sees craftsmen / owner / staff routes at all. Reaching for a
    // deep path twice suspends the account; the bare /dashboard is treated as a wrong turn.
    if (segment) {
      await registerTamper({
        kind: "route.denied",
        path: requestedPath,
        userId: user.id,
        role: user.role,
        detail: "customer account reached for a dashboard path",
        ip: clientIpFromHeaders(headerList),
      });
    }
    redirect("/account");
  }

  const access = await getAccess();
  if (!access) redirect("/login");
  const pushKey = pushSyncKey(await currentSessionToken());
  const role = access.role;
  const granted = access.permissions;
  const [craftsman, settings, notifs, unreadCount] = await Promise.all([
    access.scope === "workspace"
      ? getCraftsmanByUserId(access.workspaceUserId)
      : Promise.resolve(null),
    cachedSettings(),
    getUserNotifications(user.id, 12),
    getUnreadNotificationsCount(user.id),
  ]);

  // Account-activation gate: a craftsman whose account was not activated
  // yet by the platform team sees only this status screen (this is the
  // account-creation review, not the optional identity verification).
  if (
    access.scope === "workspace" &&
    craftsman &&
    craftsman.status !== "active"
  ) {
    const statusCopy: Record<string, { title: string; body: string }> = {
      pending: {
        title: "حسابك قيد المراجعة",
        body: "استلمنا بيانات تسجيلك وفريق حِرفتي بيراجع الحساب دلوقتي. دي خطوة تفعيل للحساب نفسه (مش توثيق)، وأول ما تتفعّل هتوصلك إشعار وهيتفتحلك لوحة التحكم وملفك هيظهر للعملاء.",
      },
      rejected: {
        title: "حسابك محتاج مراجعة إضافية",
        body: "فريق حِرفتي راجع حسابك ولسه مش جاهز للتفعيل. راجع بياناتك وتواصل مع الدعم لو محتاج مساعدة.",
      },
      suspended: {
        title: "حسابك موقوف مؤقتاً",
        body: "تم إيقاف حسابك مؤقتاً من إدارة المنصة. تواصل مع الدعم لمعرفة التفاصيل وإعادة التفعيل.",
      },
      banned: {
        title: "حسابك محظور",
        body: "تم حظر هذا الحساب لمخالفة شروط المنصة. لو شايف إن ده خطأ تواصل مع الدعم.",
      },
    };
    const copy = statusCopy[craftsman.status] ?? statusCopy.pending;
    return (
      <div className="grid min-h-screen place-items-center bg-sand-2 px-4 py-10">
        <div className="card w-full max-w-lg p-8 text-center">
          <div className="flex justify-center">
            <Logo label={settings.siteName} />
          </div>
          <span className="mx-auto mt-6 grid size-14 place-items-center rounded-2xl bg-gold/15 text-[#9a6715]">
            <Icon
              name={craftsman.status === "pending" ? "clock" : "shield"}
              className="size-7"
            />
          </span>
          <h1 className="mt-4 text-2xl">{copy.title}</h1>
          <p className="mt-3 leading-8 text-ink-2">{copy.body}</p>
          <p className="mt-3 rounded-xl bg-sand-2 px-4 py-3 text-sm text-ink-2">
            أهلاً {user.name} — {craftsman.craft} • {craftsman.city}
          </p>
          {craftsman.status === "rejected" && role === "craftsman" && (
            <form
              action={resubmitCraftsmanReviewAction}
              className="mt-4 space-y-2 text-start"
            >
              <label className="label" htmlFor="resubmission">
                حدّث وصف شغلك قبل إعادة المراجعة
              </label>
              <textarea
                id="resubmission"
                name="description"
                className="input"
                minLength={8}
                maxLength={1000}
                required
                defaultValue={craftsman.description}
              />
              <button className="btn btn-clay text-sm">
                إعادة إرسال الحساب للمراجعة
              </button>
            </form>
          )}
          <div className="mt-4 flex justify-center">
            <NotificationBell items={notifs} unreadCount={unreadCount} pushKey={pushKey} />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <AccountStatusRefresh />
            <Link href="/" className="btn btn-outline text-sm">
              <Icon name="home" className="size-4" />
              تصفح الموقع
            </Link>
            <span><ConfirmAction action={logoutAction} label="تسجيل الخروج" icon="lock" tone="neutral" triggerClassName="btn btn-ghost text-sm" title="تسجيل الخروج من الحساب؟" description="هتحتاج تكتب الإيميل وكلمة السر تاني عشان ترجع. وكل حساب له جلسة واحدة، فالدخول من جهاز تاني بيسجّل خروج الجهاز ده تلقائياً." confirmLabel="خروج" cancelLabel="فضل جوه" /></span>
          </div>
          <div className="mt-4 flex justify-center border-t border-ink/10 pt-2.5">
            <DeveloperCredit tone="light" />
          </div>
        </div>
      </div>
    );
  }

  const pendingPayments = granted.has("payments.manage")
    ? await paymentsAwaitingReview()
    : 0;

  /** Pending-work badges (1, 2, 3 …) — only boards this viewer may open are counted. */
  const counts = await pendingCountsFor(granted, {
    scope: access.scope === "workspace" ? "workspace" : "platform",
    craftsmanId: craftsman?.id ?? null,
  });

  const items = NAV.filter((item) => {
    if (!item.permission) return true;
    if (item.href === "/dashboard/reviews" && granted.has("reviews.moderate"))
      return true;
    if (access.scope === "workspace")
      return (
        granted.has(item.permission) &&
        (item.permission === "analytics.view" ||
          !ADMIN_ONLY_KEYS.includes(item.permission))
      );
    return granted.has(item.permission);
  });

  return (
    <div className="min-h-screen bg-sand-2">
      <div className="mx-auto flex max-w-[92rem] flex-col lg:flex-row">
        <aside className="shrink-0 border-b border-ink/10 bg-ink text-sand lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:overflow-y-auto lg:border-b-0">
          <div className="flex items-center justify-between p-5">
            <Link href="/">
              <Logo label={settings.siteName} variant="dark" />
            </Link>
            <span className="rounded-full border border-sand/20 px-2.5 py-1 text-micro font-bold">
              {access.isWorkspaceStaff
                ? "عضو فريق الورشة"
                : role === "owner"
                  ? "مالك المنصة"
                  : role === "admin"
                    ? "مدير"
                    : role === "moderator"
                      ? "مشرف"
                      : craftsman?.accountType === "company"
                        ? "شركة صيانة"
                        : "حرفي"}
            </span>
          </div>

          <nav
            aria-label="أقسام لوحة التحكم"
            className="workspace-nav nav-strip no-scrollbar space-y-1 px-3 pb-6"
          >
            {items.map((item) => {
              const badge = item.badge ? badgeLabel(counts[item.badge]) : "";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sand/70 transition-colors hover:bg-sand/10 hover:text-sand"
                >
                  <Icon name={item.icon} className="size-4.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {badge ? (
                    <span
                      className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-clay px-1.5 text-micro font-bold text-white tabular-nums"
                      title={`${badge} في الانتظار`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <Link
              href="/craftsmen"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sand/70 transition-colors hover:bg-sand/10 hover:text-sand"
            >
              <Icon name="search" className="size-4.5" />
              الدليل العام
            </Link>
          </nav>

          <div className="mt-auto hidden border-t border-sand/10 p-5 lg:block">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-clay font-display font-bold text-white">
                {user.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-micro text-sand/50" dir="ltr">
                  {user.email}
                </p>
              </div>
            </div>
            <span className="mt-4"><ConfirmAction action={logoutAction} label="تسجيل الخروج" icon="lock" tone="neutral" triggerClassName="btn btn-ghost w-full justify-center text-xs text-sand" title="تسجيل الخروج من الحساب؟" description="هتحتاج تكتب الإيميل وكلمة السر تاني عشان ترجع. وكل حساب له جلسة واحدة، فالدخول من جهاز تاني بيسجّل خروج الجهاز ده تلقائياً." confirmLabel="خروج" cancelLabel="فضل جوه" /></span>
            {/* desktop only: on phones the page-footer credit already carries it, and the
                sidebar must stay short enough to reach the nav without scrolling */}
            <div className="mt-3 hidden justify-center border-t border-sand/10 pt-2.5 lg:flex">
              <DeveloperCredit tone="dark" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-sand px-5 py-4 lg:px-8">
            <div>
              <p className="text-xs text-ink-3">
                {craftsman
                  ? `ملف ${craftsman.name} — ${craftsman.craft}${craftsman.verified ? " — موثّق" : ""}`
                  : "لوحة تحكم المنصة"}
              </p>
              <p className="font-display text-lg">
                أهلاً {user.name.split(" ")[0]}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ThemeToggle />
              <NotificationBell items={notifs} unreadCount={unreadCount} pushKey={pushKey} />
              {craftsman ? (
                <>
                  <CopyProfileLink slug={craftsman.slug} />
                  <Link
                    href={`/craftsmen/${craftsman.slug}`}
                    className="btn btn-outline px-3 py-2 text-xs"
                  >
                    <Icon name="eye" className="size-4" />
                    صفحتي العامة
                  </Link>
                </>
              ) : null}
              <span className="lg:hidden"><ConfirmAction action={logoutAction} label="خروج" icon="lock" tone="neutral" triggerClassName="btn btn-ghost px-3 py-2 text-xs" title="تسجيل الخروج من الحساب؟" description="هتحتاج تكتب الإيميل وكلمة السر تاني عشان ترجع. وكل حساب له جلسة واحدة، فالدخول من جهاز تاني بيسجّل خروج الجهاز ده تلقائياً." confirmLabel="خروج" cancelLabel="فضل جوه" /></span>
            </div>
          </div>

          <div className="min-w-0 overflow-x-clip p-4 sm:p-5 lg:p-8">{children}</div>
          <footer className="flex justify-center border-t border-ink/10 px-4 py-2.5">
            <DeveloperCredit tone="light" />
          </footer>
        </div>
      </div>
    </div>
  );
}
