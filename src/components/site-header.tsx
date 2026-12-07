import Link from "next/link";
import { CommandPalette } from "@/components/command-palette";
import { Icon, Logo } from "@/components/icons";
import { MobileMenu } from "@/components/mobile-menu";
import { NotificationBell } from "@/components/notification-bell";
import { currentSessionToken, getCurrentUser } from "@/lib/auth";
import { pushSyncKey } from "@/lib/push";
import { cachedSettings } from "@/lib/cache";
import { getUnreadNotificationsCount, getUserNotifications } from "@/lib/safe-data";
import { CRAFTS } from "@/lib/design";

/** Full site map lives in the side drawer (mobile + desktop) so the header stays clean. */
const NAV = [
  { href: "/", label: "الرئيسية", icon: "home" },
  { href: "/craftsmen", label: "الحرفيون", icon: "tools" },
  { href: "/nearby", label: "بالقرب منك", icon: "compass" },
  { href: "/requests", label: "سوق الخدمات", icon: "megaphone" },
  { href: "/products", label: "سوق المنتجات", icon: "grid" },
  { href: "/craftsman-requests", label: "طلبات الحرفيين", icon: "tools" },
  { href: "/jobs", label: "باحثون عن عمل", icon: "briefcase" },
  { href: "/complaints", label: "شكاوي واقتراحات", icon: "flag" },
  { href: "/compare", label: "المقارنة", icon: "scale" },
  { href: "/craftsmen?sort=top", label: "الأعلى تقييماً", icon: "star" },
  { href: "/pricing", label: "الباقات والأسعار", icon: "crown" },
  { href: "/help", label: "المساعدة والأسئلة", icon: "chat" },
];

export async function SiteHeader() {
  const [user, settings] = await Promise.all([getCurrentUser(), cachedSettings()]);
  const [notifications, unreadCount] = user
    ? await Promise.all([getUserNotifications(user.id, 12), getUnreadNotificationsCount(user.id)])
    : [[], 0];

  const isCustomer = user?.role === "customer";
  const pushKey = user ? pushSyncKey(await currentSessionToken()) : "";

  return (
    <header className="relative z-50">
      {settings.announcementOn && settings.announcement ? (
        <div className="overflow-hidden border-b border-sand/10 bg-ink py-2 text-sand">
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-7 px-4 text-xs">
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
        <div className="shell flex h-16 items-center justify-between gap-1 sm:h-[70px] sm:gap-3">
          <Link href="/" aria-label={settings.siteName} className="shrink-0">
            <Logo label={settings.siteName} />
          </Link>

          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            {/* primary CTA — always one line, pulses softly (stops under prefers-reduced-motion) */}
            <Link
              href="/craftsmen"
              className="btn btn-clay browse-pulse h-9 shrink-0 whitespace-nowrap px-2.5 py-0 text-micro leading-none sm:h-10 sm:px-4 sm:text-sm"
            >
              <Icon name="search" className="hidden size-4 shrink-0 min-[400px]:block" />
              تصفّح الحرفيين
            </Link>
            <span className="hidden md:contents"><CommandPalette /></span>

            {user ? (
              <>
                <NotificationBell items={notifications} unreadCount={unreadCount} pushKey={pushKey} />
                <Link
                  href={isCustomer ? "/account" : "/dashboard"}
                  className="btn btn-primary hidden px-3 py-2 text-xs sm:inline-flex lg:px-4 lg:py-2.5 lg:text-sm"
                >
                  <Icon name={isCustomer ? "idcard" : "briefcase"} className="size-4" />
                  <span className="hidden lg:inline">{isCustomer ? "حسابي" : "لوحتي"}</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  aria-label="دخول"
                  className="btn btn-ghost hidden shrink-0 px-3 py-2 text-xs min-[360px]:inline-flex lg:px-4 lg:py-2.5 lg:text-sm"
                >
                  <Icon name="logout" className="size-4" />
                  <span className="hidden lg:inline">دخول</span>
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
