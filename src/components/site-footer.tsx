import Link from "next/link";
import { Logo } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallAppButton } from "@/components/pwa";
import { cachedSettings } from "@/lib/cache";
const groups = [
  {
    title: "اكتشف حِرفتي",
    links: [
      ["دليل الحرفيين", "/craftsmen"],
      ["سوق الطلبات", "/requests"],
      ["بالقرب منك", "/nearby"],
      ["مقارنة الحرفيين", "/compare"],
      ["أدوات حِرفتي", "/lab"],
      ["سوق الخامات", "/materials"],
    ],
  },
  {
    title: "مساحة الحساب",
    links: [
      ["انضم كحرفي", "/join"],
      ["إنشاء حساب عميل", "/register"],
      ["تسجيل الدخول", "/login"],
      ["دعوة فريق العمل", "/join-team"],
      ["الباقات", "/pricing"],
      ["الحرفيون المحفوظون", "/favorites"],
    ],
  },
  {
    title: "مساعدة ودعم",
    links: [
      ["مركز المساعدة", "/help"],
      ["متابعة طلب", "/track"],
      ["حاسبة التكلفة", "/estimate"],
      ["طلبات الطوارئ", "/emergency"],
      ["شروط الاستخدام", "/terms"],
      ["سياسة الخصوصية", "/privacy"],
    ],
  },
];
export async function SiteFooter() {
  const settings = await cachedSettings();
  return (
    <footer className="directory-footer">
      <div className="editorial-shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo variant="dark" label={settings.siteName} />
            <p>
              منصّة مصرية بتجمع أصحاب الصنعة والعملاء في مكان واحد. حرفة مناسبة
              لكل شغلانة.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <ThemeToggle />
              <InstallAppButton />
            </div>
          </div>
          {groups.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <nav aria-label={g.title}>
                {g.links.map(([label, href]) => (
                  <Link href={href} key={href}>
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>
        <div className="footer-end">
          <span>
            © {new Date().getFullYear()} {settings.siteName}. جميع الحقوق
            محفوظة.
          </span>
          <span dir="ltr">
            {settings.developerUrl ? (
              <a href={settings.developerUrl} rel="noreferrer">
                EL-Sayed Hasan
              </a>
            ) : (
              "EL-Sayed Hasan"
            )}{" "}
            <i /> HIRFATI
          </span>
        </div>
      </div>
    </footer>
  );
}
