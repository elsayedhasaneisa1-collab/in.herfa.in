import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { MobileMenu } from "@/components/mobile-menu";
import { NotificationBell } from "@/components/notification-bell";
import { InstallAppButton } from "@/components/pwa";
import { getCurrentUser } from "@/lib/auth";
import { cachedSettings } from "@/lib/cache";
import { getUnreadNotificationsCount, getUserNotifications } from "@/lib/data";
import { CRAFTS } from "@/lib/design";

const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/craftsmen", label: "الحرفيون" },
  { href: "/nearby", label: "بالقرب منك" },
  { href: "/requests", label: "سوق الخدمات" },
  { href: "/compare", label: "المقارنة" },
  { href: "/pricing", label: "الباقات" },
];

export async function SiteHeader() {
  const [user, settings] = await Promise.all([getCurrentUser(), cachedSettings()]);
  const [notifications, unreadCount] = user
    ? await Promise.all([getUserNotifications(user.id, 12), getUnreadNotificationsCount(user.id)])
    : [[], 0];

  const isCustomer = user?.role === "customer";

  return (
    <header className="relative z-50">
      {settings.announcementOn && settings.announcement ? (
        <div className="overflow-hidden bg-ink py-2 text-sand">
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-8 px-4 text-[13px]">
                {CRAFTS.slice(0, 10).map((craft) => (
                  <span key={`${dup}-${craft.key}`} className="flex items-center gap-2 whitespace-nowrap">
                    <Icon name={craft.icon} className="size-4 text-clay-2" />
                    {craft.label}
                    <span className="text-sand/40">✦</span>
                  </span>
                ))}
                <span className="whitespace-nowrap text-sand/70">{settings.announcement}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="sticky top-0 z-50 border-b border-ink/10 bg-sand/85 backdrop-blur-xl">
        <div className="shell flex h-[72px] items-center justify-between gap-4">
          <Link href="/" aria-label={settings.siteName} className="shrink-0">
            <Logo label={settings.siteName} />
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="link-underline text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <InstallAppButton className="hidden md:inline-flex" />
            <Link
              href="/favorites"
              aria-label="المفضلة"
              title="الحرفيون المحفوظون"
              className="grid size-10 place-items-center rounded-full border border-ink/15 bg-[#fffdf8] text-ink-2 transition-colors hover:border-clay hover:text-clay"
            >
              <Icon name="heart" className="size-4.5" />
            </Link>

            {user ? (
              <>
                <NotificationBell items={notifications} unreadCount={unreadCount} />
                <Link
                  href={isCustomer ? "/account" : "/dashboard"}
                  className="btn btn-primary hidden sm:inline-flex"
                >
                  <Icon name={isCustomer ? "idcard" : "briefcase"} className="size-4" />
                  {isCustomer ? "حسابي" : "لوحتي"}
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost hidden sm:inline-flex">
                  دخول
                </Link>
                <Link href="/register" className="btn btn-outline hidden md:inline-flex">
                  حساب عميل
                </Link>
                <Link href="/join" className="btn btn-clay hidden sm:inline-flex">
                  <Icon name="sparkles" className="size-4" />
                  انضم كحرفي
                </Link>
              </>
            )}
            <MobileMenu nav={NAV} loggedIn={Boolean(user)} isCustomer={Boolean(isCustomer)} />
          </div>
        </div>
      </div>
    </header>
  );
}
