import Link from "next/link";
import {
  BriefcaseBusiness,
  CircleHelp,
  Globe2,
  MapPin,
  UserRound,
} from "lucide-react";
import { Logo } from "@/components/icons";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLinks } from "@/components/nav-links";
import { NotificationBell } from "@/components/notification-bell";
import { getCurrentUser } from "@/lib/auth";
import { cachedSettings } from "@/lib/cache";
import { getUnreadNotificationsCount, getUserNotifications } from "@/lib/data";

const MENU = [
  { href: "/", label: "الرئيسية", icon: "home" },
  { href: "/craftsmen", label: "دليل الحرفيين", icon: "tools" },
  { href: "/requests", label: "سوق الطلبات", icon: "briefcase" },
  { href: "/#crafts", label: "تصفّح الحِرف", icon: "grid" },
  { href: "/#how-it-works", label: "إزاي بتشتغل؟", icon: "compass" },
  { href: "/lab", label: "أدوات حِرفتي", icon: "gear" },
  { href: "/pricing", label: "الباقات", icon: "crown" },
  { href: "/nearby", label: "بالقرب منك", icon: "pin" },
];
export async function SiteHeader() {
  const [user, settings] = await Promise.all([
    getCurrentUser(),
    cachedSettings(),
  ]);
  const [items, unread] = user
    ? await Promise.all([
        getUserNotifications(user.id, 18),
        getUnreadNotificationsCount(user.id),
      ])
    : [[], 0];
  return (
    <header className="editorial-header">
      <div className="utility-bar">
        <div className="editorial-shell utility-inner">
          <span>
            <i className="utility-dot" />
            دليلك لأهل الصنعة في مصر
          </span>
          <div>
            <Link href="/help">
              <CircleHelp size={13} />
              مركز المساعدة
            </Link>
            <i className="utility-sep" />
            <span>
              <MapPin size={13} />
              مصر
            </span>
            <span className="egypt-flag" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="editorial-shell site-nav-row">
        <Link href="/" className="home-brand" aria-label="حِرفتي — الرئيسية">
          <Logo label={settings.siteName} />
        </Link>
        <NavLinks />
        <div className="header-actions">
          {user ? (
            <>
              <NotificationBell items={items} unreadCount={unread} />
              <Link
                className="join-button"
                href={user.role === "customer" ? "/account" : "/dashboard"}
              >
                <UserRound size={16} />
                حسابي
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="login-link">
                <UserRound size={16} />
                تسجيل الدخول
              </Link>
              <Link href="/join" className="join-button">
                <BriefcaseBusiness size={16} />
                انضم كحرفي
              </Link>
            </>
          )}
          <MobileMenu
            nav={MENU}
            loggedIn={!!user}
            isCustomer={user?.role === "customer"}
          />
        </div>
      </div>
    </header>
  );
}
