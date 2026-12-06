import { unstable_cache } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";

/**
 * Footer content is controlled exclusively by the platform OWNER
 * (stored in site_settings under the "footer" key).
 * The developer credit is NOT part of these settings — it is fixed in code.
 */
export const DEVELOPER_NAME = "EL-sayed Hasan";
export const DEVELOPER_URL = "https://sayed-hasan-iesa.vercel.app/";

export type FooterLink = { label: string; href: string };
export type FooterGroup = { title: string; links: FooterLink[] };

export type FooterSettings = {
  about: string;
  copyright: string;
  showLinks: boolean;
  showSocial: boolean;
  showThemeToggle: boolean;
  showInstall: boolean;
  groups: FooterGroup[];
};

export const DEFAULT_FOOTER: FooterSettings = {
  about:
    "دليلك لأمهر الحرفيين الموثّقين في مصر. شوف أعمالهم وتقييمات عملائهم الحقيقية، قارن بينهم، وتواصل مع الأنسب ليك.",
  copyright: "كل الحقوق محفوظة.",
  showLinks: true,
  showSocial: true,
  showThemeToggle: false,
  showInstall: false,
  groups: [
    {
      title: "اكتشف الحرفيين",
      links: [
        { label: "دليل الحرفيين", href: "/craftsmen" },
        { label: "الأعلى تقييماً", href: "/craftsmen?sort=top" },
        { label: "حرفيين بالقرب منك", href: "/nearby" },
        { label: "تصفّح التخصصات", href: "/#crafts" },
        { label: "من شغل الحرفيين", href: "/#works" },
        { label: "مقارنة الحرفيين", href: "/compare" },
        { label: "تحدي أفضل حرفي", href: "/challenge" },
        { label: "الحرفيون المحفوظون", href: "/favorites" },
      ],
    },
    {
      title: "خدمات للزوار",
      links: [
        { label: "اطلب خدمة واستقبل عروض أسعار", href: "/requests" },
        { label: "متابعة حالة طلب", href: "/track" },
        { label: "حاسبة التكلفة", href: "/estimate" },
        { label: "حرفي الطوارئ", href: "/emergency" },
        { label: "سوق الخامات", href: "/materials" },
        { label: "مركز المساعدة", href: "/help" },
      ],
    },
  ],
};

/** Only internal paths or HTTPS links are accepted. */
export function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (!href || href.length > 300) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const u = new URL(href);
    if (u.protocol === "https:" && !u.username && !u.password) return u.toString();
  } catch {
    /* invalid */
  }
  return null;
}

export function groupsToText(groups: FooterGroup[]): string {
  return groups
    .map((g) => [`# ${g.title}`, ...g.links.map((l) => `${l.label} | ${l.href}`)].join("\n"))
    .join("\n\n");
}

/** Parse "# title" + "label | href" lines. Max 4 groups × 12 links. */
export function parseGroups(text: string): FooterGroup[] {
  const groups: FooterGroup[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      const title = line.replace(/^#+/, "").trim().slice(0, 60);
      if (title && groups.length < 4) groups.push({ title, links: [] });
      continue;
    }
    const current = groups[groups.length - 1];
    if (!current || current.links.length >= 12) continue;
    const [label, href] = line.split("|").map((p) => p.trim());
    const safe = href ? safeHref(href) : null;
    if (label && safe) current.links.push({ label: label.slice(0, 60), href: safe });
  }
  return groups;
}

function normalize(value: unknown): FooterSettings {
  const v = (typeof value === "object" && value !== null ? value : {}) as Partial<FooterSettings>;
  const groups = Array.isArray(v.groups)
    ? v.groups
        .filter((g) => g && typeof g.title === "string" && Array.isArray(g.links))
        .map((g) => ({
          title: String(g.title).slice(0, 60),
          links: g.links
            .map((l) => ({ label: String(l?.label ?? "").slice(0, 60), href: safeHref(String(l?.href ?? "")) }))
            .filter((l): l is FooterLink => !!l.label && !!l.href),
        }))
    : DEFAULT_FOOTER.groups;
  const b = (x: unknown, d: boolean) => (typeof x === "boolean" ? x : d);
  return {
    about: typeof v.about === "string" ? v.about.slice(0, 400) : DEFAULT_FOOTER.about,
    copyright: typeof v.copyright === "string" ? v.copyright.slice(0, 160) : DEFAULT_FOOTER.copyright,
    showLinks: b(v.showLinks, true),
    showSocial: b(v.showSocial, true),
    showThemeToggle: b(v.showThemeToggle, false),
    showInstall: b(v.showInstall, false),
    groups,
  };
}

export async function getFooterSettings(): Promise<FooterSettings> {
  try {
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, "footer"))
      .limit(1);
    return normalize(row?.value);
  } catch {
    return DEFAULT_FOOTER;
  }
}

/** Cached for peak traffic; invalidated by the "footer" tag on owner save. */
export const cachedFooter = () =>
  unstable_cache(() => getFooterSettings(), ["footer-settings"], {
    revalidate: 300,
    tags: ["footer"],
  })();
