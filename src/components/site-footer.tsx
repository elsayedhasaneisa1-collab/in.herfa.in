import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { cachedSettings } from "@/lib/cache";
import { CRAFTS } from "@/lib/design";

export async function SiteFooter() {
  const settings = await cachedSettings();
  const year = new Date().getFullYear();
  const developerUrl = settings.developerUrl || process.env.NEXT_PUBLIC_DEVELOPER_URL || "";

  return (
    <footer className="mt-24 bg-ink text-sand">
      <div className="shell grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo label={settings.siteName} variant="dark" />
          <p className="mt-5 max-w-sm text-sm leading-7 text-sand/65">
            {settings.tagline}. منصة مصرية بتجمع أصحاب الحرف والشركات المعتمدة في كل المحافظات مع
            طلبات أسعار شفافة وتقييمات حقيقية.
          </p>
          <div className="mt-6 flex items-center gap-2">
            {[
              { href: settings.facebook, icon: "facebook", label: "فيسبوك" },
              { href: settings.tiktok, icon: "tiktok", label: "تيك توك" },
              { href: settings.instagram, icon: "instagram", label: "انستجرام" },
            ].map((social) => (
              <a
                key={social.icon}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                aria-label={social.label}
                className="grid size-10 place-items-center rounded-full border border-sand/20 transition-colors hover:border-clay hover:bg-clay hover:text-white"
              >
                <Icon name={social.icon} className="size-4.5" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-base font-semibold">للعملاء والزوار</h3>
          <ul className="mt-4 space-y-3 text-sm text-sand/65">
            <li>
              <Link href="/craftsmen" className="transition-colors hover:text-clay-2">
                دليل الحرفيين
              </Link>
            </li>
            <li>
              <Link href="/requests" className="transition-colors hover:text-clay-2">
                سوق الخدمات وطلب عروض أسعار
              </Link>
            </li>
            <li>
              <Link href="/compare" className="transition-colors hover:text-clay-2">
                مقارنة الحرفيين
              </Link>
            </li>
            <li>
              <Link href="/track" className="transition-colors hover:text-clay-2">
                متابعة حالة طلب
              </Link>
            </li>
            <li>
              <Link href="/favorites" className="transition-colors hover:text-clay-2">
                الحرفيون المحفوظون
              </Link>
            </li>
            <li>
              <Link href="/estimate" className="transition-colors hover:text-clay-2">
                حاسبة التكلفة
              </Link>
            </li>
            <li>
              <Link href="/emergency" className="transition-colors hover:text-clay-2">
                حرفي الطوارئ
              </Link>
            </li>
            <li>
              <Link href="/challenge" className="transition-colors hover:text-clay-2">
                تحدي أفضل حرفي
              </Link>
            </li>
            <li>
              <Link href="/materials" className="transition-colors hover:text-clay-2">
                سوق الخامات
              </Link>
            </li>
            <li>
              <Link href="/help" className="transition-colors hover:text-clay-2">
                مركز المساعدة
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-base font-semibold">للحرفيين والشركات</h3>
          <ul className="mt-4 space-y-3 text-sm text-sand/65">
            <li>
              <Link href="/join" className="transition-colors hover:text-clay-2">
                انضم كحرفي أو شركة صيانة
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="transition-colors hover:text-clay-2">
                الباقات والاشتراكات
              </Link>
            </li>
            <li>
              <Link href="/register" className="transition-colors hover:text-clay-2">
                إنشاء حساب عميل
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition-colors hover:text-clay-2">
                تسجيل الدخول
              </Link>
            </li>
            {CRAFTS.slice(0, 2).map((craft) => (
              <li key={craft.key}>
                <Link
                  href={`/craftsmen?craft=${encodeURIComponent(craft.key)}`}
                  className="transition-colors hover:text-clay-2"
                >
                  حرفيو {craft.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-base font-semibold">كلمنا</h3>
          <ul className="mt-4 space-y-3 text-sm text-sand/65">
            <li className="flex items-center gap-2">
              <Icon name="phone" className="size-4 text-clay-2" />
              <a href={`tel:${settings.phone}`} dir="ltr" className="hover:text-clay-2">
                {settings.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Icon name="chat" className="size-4 text-clay-2" />
              <a href={`mailto:${settings.email}`} className="hover:text-clay-2">
                {settings.email}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Icon name="pin" className="size-4 text-clay-2" />
              {settings.address}
            </li>
          </ul>
          <div className="mt-6 rounded-2xl border border-sand/15 bg-sand/5 p-4 text-xs leading-6 text-sand/60">
            حرفيون موثّقون وتقييمات حقيقية من عملاء اشتغلوا فعلاً في كل محافظات مصر.
          </div>
        </div>
      </div>

      <div className="border-t border-sand/10">
        <div className="shell flex flex-col items-center justify-between gap-3 py-5 text-xs text-sand/50 sm:flex-row">
          <p>
            © {year} {settings.siteName} — كل الحقوق محفوظة.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/terms" className="transition-colors hover:text-sand">
              شروط الاستخدام
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-sand">
              سياسة الخصوصية
            </Link>
            <span className="text-sand/50">
              Developed By{" "}
              {developerUrl ? (
                <a
                  href={developerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-clay-2 underline-offset-4 transition-colors hover:text-gold hover:underline"
                >
                  EL-Sayed Hasan
                </a>
              ) : (
                <span className="font-semibold text-clay-2">EL-Sayed Hasan</span>
              )}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
