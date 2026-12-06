import Link from "next/link";
import { Logo } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallAppButton } from "@/components/pwa";
import { cachedSettings } from "@/lib/cache";

const DEVELOPER_URL = "https://sayed-hasan-iesa.vercel.app/";

export async function SiteFooter() {
  const settings = await cachedSettings();
  const groups = settings.footerGroups;

  return (
    <footer className="directory-footer">
      <div className="editorial-shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo variant="dark" label={settings.siteName} />
            <p>{settings.footerBrandText}</p>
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
                  <Link href={href} key={`${g.title}-${href}-${label}`}>
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>
        <div className="footer-end">
          <span>
            © {new Date().getFullYear()} {settings.siteName}. جميع الحقوق محفوظة.
          </span>
          <span
            dir="ltr"
            className="font-mono text-xs sm:text-sm"
            aria-label='Developed by "EL-sayed Hasan™" andPowerd=true'
          >
            {"<Developed by =\""}
            <a
              href={DEVELOPER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-current underline-offset-4 hover:opacity-80"
            >
              EL-sayed Hasan™
            </a>
            {'" andPowerd=true/>'}
          </span>
        </div>
      </div>
    </footer>
  );
}
