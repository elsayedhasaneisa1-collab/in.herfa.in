import Link from "next/link";
import { CommandPalette } from "@/components/command-palette";
import { Icon, Logo } from "@/components/icons";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLinks } from "@/components/nav-links";
import { NotificationBell } from "@/components/notification-bell";
import { InstallAppButton } from "@/components/pwa";
import { ThemeToggle } from "@/components/theme-toggle";
import { currentSessionToken, getCurrentUser } from "@/lib/auth";
import { pushSyncKey } from "@/lib/push";
import { cachedSettings } from "@/lib/cache";
import { getUnreadNotificationsCount, getUserNotifications } from "@/lib/safe-data";
import { CRAFTS } from "@/lib/design";

const NAV = [
  { href: "/", label: "الرئيسية", icon: "sparkles" },
  { href: "/craftsmen", label: "الحرفيون", icon: "tools" },
  { href: "/nearby", label: "بالقرب منك", icon: "compass" },
  { href: "/requests", label: "سوق الخدمات", icon: "megaphone" },
  { href: "/compare", label: "المقارنة", icon: "scale" },
  { href: "/craftsmen?sort=top", label: "الأعلى تقييماً", icon: "star" },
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
                {CRAFTS.slice(0, 0).map((craft) => (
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
                <span className="whitespace-nowrap font-medium">{settings.announcement}</span>
                <span className="text-sand/30">•</span>
                <span className="whitespace-nowrap font-medium">{settings.announcement}</span>
                <span className="text-sand/30">•</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="sticky top-0 z-50 border-b border-ink/10 bg-sand/88 backdrop-blur-xl">
        <div className="shell flex h-16 items-center justify-between gap-3 sm:h-[70px]">
          <Link href="/" aria-label={settings.siteName} className="shrink-0">
            <Logo label={settings.siteName} />
          </Link>

          <NavLinks />

          <div className="flex items-center gap-2">
            <span className="hidden md:contents"><CommandPalette /></span>
            <span className="hidden md:contents"><ThemeToggle /></span>
            <InstallAppButton className="hidden xl:inline-flex" />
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
              className="hidden size-10 place-items-center rounded-full border border-ink/15 bg-[#fffdf8] text-ink-2 shadow-2xs md:grid transition-all hover:-translate-y-0.5 hover:border-clay hover:text-clay"
            >
              <Icon name="heart" className="size-4.5" />
            </Link>

            {user ? (
              <>
                <NotificationBell items={notifications} unreadCount={unreadCount} pushKey={user ? pushSyncKey(await currentSessionToken()) : ""} />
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
                <Link href="/join" className="btn btn-outline hidden px-4 py-2 text-sm lg:inline-flex">
                  <Icon name="briefcase" className="size-3.5" />
                  انضم كحرفي
                </Link>
                <Link href="/craftsmen" className="btn btn-outline rounded-full px-3.5 py-1.5 text-xs sm:hidden">
                  تصفّح الحرفيين
                </Link>
                <Link href="/craftsmen" className="btn btn-clay hidden px-4 py-2 text-sm sm:inline-flex">
                  <Icon name="search" className="size-3.5" />
                  تصفّح الحرفيين
                </Link>
              </>
            )}
            <MobileMenu nav={NAV} loggedIn={Boolean(user)} isCustomer={Boolean(isCustomer)} side={settings.drawerSide} />
          </div>
        </div>
      </div>
    </header>
  );
}
