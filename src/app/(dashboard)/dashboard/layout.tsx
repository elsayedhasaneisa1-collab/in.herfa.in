import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { resubmitCraftsmanReviewAction } from "@/app/actions/dashboard";
import { CopyProfileLink } from "@/components/copy-link";
import { Icon, Logo } from "@/components/icons";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/auth";
import {
  getCraftsmanByUserId,
  getUnreadNotificationsCount,
  getUserNotifications,
} from "@/lib/data";
import { getStaffForUser } from "@/lib/guard";
import { normalizeRole, PLATFORM_ONLY_KEYS, resolvePermissions, type PermissionKey } from "@/lib/permissions";
import { cachedSettings } from "@/lib/cache";
import { paymentsAwaitingReview } from "@/lib/payments";

const NAV: Array<{
  href: string;
  label: string;
  icon: string;
  permission?: PermissionKey;
}> = [
  { href: "/dashboard", label: "نظرة عامة", icon: "chart" },
  { href: "/dashboard/profile", label: "ملفي والمعرض والموقع", icon: "idcard", permission: "profile.edit" },
  { href: "/dashboard/calendar", label: "التقويم والمواعيد", icon: "calendar", permission: "profile.edit" },
  { href: "/dashboard/market", label: "سوق الطلبات والعروض", icon: "megaphone", permission: "quotes.manage" },
  { href: "/dashboard/card", label: "بطاقتي", icon: "palette", permission: "card.edit" },
  { href: "/dashboard/leads", label: "الطلبات المباشرة", icon: "chat", permission: "leads.view" },
  { href: "/dashboard/reviews", label: "التقييمات", icon: "star", permission: "reviews.reply" },
  { href: "/dashboard/team", label: "الطاقم والصلاحيات", icon: "users", permission: "team.view" },
  { href: "/dashboard/subscription", label: "الاشتراك", icon: "crown", permission: "subscription.manage" },
  { href: "/dashboard/craftsmen", label: "إدارة الحرفيين", icon: "tools", permission: "craftsmen.manage" },
  { href: "/dashboard/users", label: "العملاء والحظر", icon: "users", permission: "users.manage" },
  { href: "/dashboard/verifications", label: "طلبات التوثيق", icon: "shield", permission: "verifications.manage" },
  { href: "/dashboard/requests", label: "طلبات السوق", icon: "briefcase", permission: "requests.manage" },
  { href: "/dashboard/taxonomy", label: "التخصصات والمحافظات", icon: "pin", permission: "taxonomy.manage" },
  { href: "/dashboard/ads", label: "الإعلانات", icon: "tag", permission: "ads.manage" },
  { href: "/dashboard/plans", label: "الباقات والاشتراكات", icon: "crown", permission: "plans.manage" },
  { href: "/dashboard/reports", label: "البلاغات والحماية", icon: "flag", permission: "reports.manage" },
  { href: "/dashboard/analytics", label: "تحليلات المنصة", icon: "chart", permission: "analytics.view" },
  { href: "/dashboard/payments", label: "مراجعة المدفوعات", icon: "wallet", permission: "payments.manage" },
  { href: "/dashboard/payment-methods", label: "وسائل الدفع", icon: "building", permission: "payment_methods.manage" },
  { href: "/dashboard/security", label: "الأمان والسجل", icon: "shield", permission: "security.view" },
  { href: "/dashboard/admins", label: "المدراء والصلاحيات", icon: "users", permission: "admins.manage" },
  { href: "/dashboard/settings", label: "إعدادات الموقع", icon: "gear", permission: "settings.manage" },
];

const ADMIN_ONLY_KEYS: PermissionKey[] = PLATFORM_ONLY_KEYS;

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "customer") redirect("/account");

  const role = normalizeRole(user.role);
  const [staffRow, craftsman, settings, notifs, unreadCount] = await Promise.all([
    role === "admin" || role === "moderator" ? getStaffForUser(user.id) : Promise.resolve(null),
    role === "craftsman" ? getCraftsmanByUserId(user.id) : Promise.resolve(null),
    cachedSettings(),
    getUserNotifications(user.id, 12),
    getUnreadNotificationsCount(user.id),
  ]);

  const granted = new Set<string>(
    resolvePermissions({ role, staffPermissions: staffRow?.permissions ?? null }),
  );

  const pendingPayments = granted.has("payments.manage") ? await paymentsAwaitingReview() : 0;

  const items = NAV.filter((item) => {
    if (!item.permission) return true;
    if (role === "craftsman") return !ADMIN_ONLY_KEYS.includes(item.permission);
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
            <span className="rounded-full border border-sand/20 px-2.5 py-1 text-[10px] font-bold">
              {role === "owner"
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

          <nav className="space-y-1 px-3 pb-6">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sand/70 transition-colors hover:bg-sand/10 hover:text-sand"
              >
                <Icon name={item.icon} className="size-4.5" />
                {item.label}
              </Link>
            ))}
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
                <p className="truncate text-[11px] text-sand/50" dir="ltr">
                  {user.email}
                </p>
              </div>
            </div>
            <form action={logoutAction} className="mt-4">
              <button type="submit" className="btn btn-ghost w-full justify-center text-xs text-sand">
                <Icon name="lock" className="size-4" />
                تسجيل الخروج
              </button>
            </form>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-sand px-5 py-4 lg:px-8">
            <div>
              <p className="text-xs text-ink-3">
                {craftsman
                  ? `ملف ${craftsman.name} — ${craftsman.craft} ${craftsman.verified ? "✓ موثّق" : ""}`
                  : "لوحة تحكم المنصة"}
              </p>
              <p className="font-display text-lg">أهلاً {user.name.split(" ")[0]} 👋</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ThemeToggle />
              <NotificationBell items={notifs} unreadCount={unreadCount} />
              {craftsman ? (
                <>
                  <CopyProfileLink slug={craftsman.slug} />
                  <Link href={`/craftsmen/${craftsman.slug}`} className="btn btn-outline px-3 py-2 text-xs">
                    <Icon name="eye" className="size-4" />
                    صفحتي العامة
                  </Link>
                </>
              ) : null}
              <form action={logoutAction} className="lg:hidden">
                <button type="submit" className="btn btn-ghost px-3 py-2 text-xs">
                  خروج
                </button>
              </form>
            </div>
          </div>

          <div className="p-5 lg:p-8">
            {craftsman && craftsman.status !== "active" ? (
              <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-gold/40 bg-gold/10 p-4 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/70 text-clay">
                    <Icon name={craftsman.status === "rejected" ? "alert" : "clock"} className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold">
                      {craftsman.status === "pending"
                        ? "طلب تفعيل حسابك قيد المراجعة"
                        : craftsman.status === "rejected"
                          ? "طلب تفعيل الحساب يحتاج إلى تعديل"
                          : "ملفك غير ظاهر للعملاء حاليًا"}
                    </p>
                    <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-2">
                      {craftsman.status === "pending"
                        ? "هذه مراجعة لبيانات إنشاء الحساب قبل عرض ملفك، وليست توثيقًا للهوية. سيظهر ملفك في الدليل بعد موافقة المالك."
                        : craftsman.status === "rejected"
                          ? "راجع بيانات الملف، ثم أعد إرساله للمراجعة. تفعيل الحساب منفصل عن طلب توثيق الهوية."
                          : "يمكنك مراجعة بياناتك، لكن ملفك لن يظهر في الدليل حتى يعاد تفعيله."}
                    </p>
                  </div>
                </div>
                {craftsman.status === "rejected" ? (
                  <form action={resubmitCraftsmanReviewAction}>
                    <button type="submit" className="btn btn-clay px-4 py-2 text-xs">
                      إعادة إرسال طلب التفعيل
                    </button>
                  </form>
                ) : null}
              </div>
            ) : null}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
