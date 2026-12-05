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
  { href: "/", label: "الرئيسية", icon: "sparkles" },
  { href: "/craftsmen", label: "الحرفيون", icon: "tools" },
  { href: "/nearby", label: "بالقرب منك", icon: "compass" },
  { href: "/requests", label: "سوق الخدمات", icon: "megaphone" },
  { href: "/compare", label: "المقارنة", icon: "scale" },
  { href: "/pricing", label: "الباقات", icon: "crown" },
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
        <div className="overflow-hidden border-b border-sand/10 bg-ink py-2 text-sand">
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-7 px-4 text-[13px]">
                {CRAFTS.slice(0, 10).map((craft) => (
                  <Link
                    key={`${dup}-${craft.key}`}
                    href={`/craftsmen?craft=${encodeURIComponent(craft.key)}`}
                    className="group flex items-center gap-2 whitespace-nowrap transition-colors hover:text-clay-2"
                  >
                    <span className="grid size-6 place-items-center rounded-lg border border-sand/15 bg-sand/10 text-clay-2 transition-transform group-hover:scale-110">
                      <Icon name={craft.icon} className="size-3.5" />
                    </span>
                    <span className="font-medium">{craft.label}</span>
                    <span className="text-sand/30">•</span>
                  </Link>
                ))}
                <span className="whitespace-nowrap font-medium text-gold">{settings.announcement}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="sticky top-0 z-50 border-b border-ink/10 bg-sand/90 backdrop-blur-xl">
        <div className="shell flex h-[74px] items-center justify-between gap-4">
          <Link href="/" aria-label={settings.siteName} className="shrink-0">
            <Logo label={settings.siteName} />
          </Link>

          <nav className="hidden items-center gap-1.5 xl:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[14px] font-semibold text-ink-2 transition-all hover:bg-ink/6 hover:text-ink"
              >
                <Icon
                  name={item.icon}
                  className="size-4 text-ink-3 transition-colors group-hover:text-clay"
                />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <InstallAppButton className="hidden md:inline-flex" />
            <Link
              href="/emergency"
              title="طلب حرفي طوارئ 24 ساعة"
              className="hidden items-center gap-1.5 rounded-full border border-clay/30 bg-clay/10 px-3 py-2 text-xs font-bold text-clay transition-all hover:bg-clay hover:text-white md:inline-flex"
            >
              <Icon name="zap" className="size-3.5" />
              طوارئ
            </Link>
            <Link
              href="/favorites"
              aria-label="المفضلة"
              title="الحرفيون المحفوظون"
              className="grid size-10 place-items-center rounded-full border border-ink/15 bg-[#fffdf8] text-ink-2 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-clay hover:text-clay"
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
