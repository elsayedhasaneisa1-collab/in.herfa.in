import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallAppButton } from "@/components/pwa";
import { cachedSettings } from "@/lib/cache";
import { cachedFooter, DEVELOPER_NAME, DEVELOPER_URL, safeHref } from "@/lib/footer";

function FooterLinkItem({ label, href }: { label: string; href: string }) {
  const cls = "transition-colors hover:text-clay-2";
  return href.startsWith("/") ? (
    <Link href={href} className={cls}>
      {label}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {label}
    </a>
  );
}

/** Mandatory developer credit — fixed in code, not editable from any dashboard. */
function DeveloperCredit() {
  return (
    <span
      className="block whitespace-nowrap font-mono leading-none tracking-tight text-sand/45"
      style={{ fontSize: "clamp(8.5px, 2.55vw, 11px)" }}
      dir="ltr"
      translate="no"
    >
      &lt;Developed by =&quot;
      <a
        href={DEVELOPER_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-clay-2 underline underline-offset-2 transition-colors hover:text-gold"
      >
        {DEVELOPER_NAME}
      </a>
      ™&quot; andPowerd=true/&gt;
    </span>
  );
}

export async function SiteFooter() {
  const [settings, footer] = await Promise.all([cachedSettings(), cachedFooter()]);
  const year = new Date().getFullYear();
  const social = [
    { href: settings.facebook, icon: "facebook", label: "فيسبوك" },
    { href: settings.tiktok, icon: "tiktok", label: "تيك توك" },
    { href: settings.instagram, icon: "instagram", label: "انستجرام" },
  ]
    .map((s) => ({ ...s, href: s.href ? safeHref(s.href) : null }))
    .filter((s): s is { href: string; icon: string; label: string } => !!s.href);

  return (
    <footer className="mt-24 bg-ink text-sand">
      <div className="shell grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo label={settings.siteName} variant="dark" />
          {footer.about && <p className="mt-5 max-w-sm text-sm leading-7 text-sand/65">{footer.about}</p>}
          {footer.showSocial && social.length > 0 && (
            <div className="mt-6 flex items-center gap-2">
              {social.map((s) => (
                <a
                  key={s.icon}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid size-10 place-items-center rounded-full border border-sand/20 transition-colors hover:border-clay hover:bg-clay hover:text-white"
                >
                  <Icon name={s.icon} className="size-4.5" />
                </a>
              ))}
            </div>
          )}
          {(footer.showThemeToggle || footer.showInstall) && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {footer.showThemeToggle && <ThemeToggle />}
              {footer.showInstall && <InstallAppButton />}
            </div>
          )}
        </div>

        {footer.showLinks &&
          footer.groups.map((g) => (
            <div key={g.title}>
              <h3 className="text-base font-semibold">{g.title}</h3>
              <ul className="mt-4 space-y-3 text-sm text-sand/65">
                {g.links.map((l) => (
                  <li key={l.href + l.label}>
                    <FooterLinkItem label={l.label} href={l.href} />
                  </li>
                ))}
              </ul>
            </div>
          ))}

        <div>
          <h3 className="text-base font-semibold">كلمنا</h3>
          <ul className="mt-4 space-y-3 text-sm text-sand/65">
            {settings.phone && (
              <li className="flex items-center gap-2">
                <Icon name="phone" className="size-4 text-clay-2" />
                <a href={`tel:${settings.phone}`} dir="ltr" className="hover:text-clay-2">
                  {settings.phone}
                </a>
              </li>
            )}
            {settings.whatsapp && (
              <li className="flex items-center gap-2">
                <Icon name="whatsapp" className="size-4 text-clay-2" />
                <a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-clay-2">
                  واتساب
                </a>
              </li>
            )}
            {settings.email && (
              <li className="flex items-center gap-2">
                <Icon name="chat" className="size-4 text-clay-2" />
                <a href={`mailto:${settings.email}`} className="hover:text-clay-2">
                  {settings.email}
                </a>
              </li>
            )}
            {settings.address && (
              <li className="flex items-center gap-2">
                <Icon name="pin" className="size-4 text-clay-2" />
                {settings.address}
              </li>
            )}
          </ul>
          <div className="mt-6 rounded-2xl border border-sand/15 bg-sand/5 p-4 text-xs leading-6 text-sand/60">
            حرفيون موثّقون وتقييمات حقيقية من عملاء اشتغلوا فعلاً في كل محافظات مصر.
          </div>
        </div>
      </div>

      <div className="border-t border-sand/10">
        <div className="shell flex flex-col items-center justify-between gap-3 pt-5 text-xs text-sand/50 sm:flex-row">
          <p>
            © {year} {settings.siteName} — {footer.copyright}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/terms" className="transition-colors hover:text-sand">
              شروط الاستخدام
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-sand">
              سياسة الخصوصية
            </Link>
          </div>
        </div>
        <div className="shell flex justify-center pb-5 pt-3">
          <DeveloperCredit />
        </div>
      </div>
    </footer>
  );
}
