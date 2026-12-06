import { cache } from "react";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";

export type FooterLink = [label: string, href: string];
export type FooterGroup = { title: string; links: FooterLink[] };

export const DEFAULT_FOOTER_GROUPS: FooterGroup[] = [
  {
    title: "اكتشف حِرفتي",
    links: [
      ["دليل الحرفيين", "/craftsmen"],
      ["سوق الطلبات", "/requests"],
      ["بالقرب منك", "/nearby"],
      ["مقارنة الحرفيين", "/compare"],
      ["سوق الخامات", "/materials"],
    ],
  },
  {
    title: "مساحة الحساب",
    links: [
      ["تصفح الحرفيين", "/craftsmen"],
      ["إنشاء حساب عميل", "/register"],
      ["تسجيل الدخول", "/login"],
      ["اطلب عرض سعر", "/requests"],
      ["الباقات", "/pricing"],
      ["الحرفيون المحفوظون", "/favorites"],
    ],
  },
  {
    title: "مساعدة ودعم",
    links: [
      ["مركز المساعدة", "/help"],
      ["ملفات الهوية والتشغيل", "/resources"],
      ["متابعة طلب", "/track"],
      ["حاسبة التكلفة", "/estimate"],
      ["طلبات الطوارئ", "/emergency"],
      ["شروط الاستخدام", "/terms"],
      ["سياسة الخصوصية", "/privacy"],
    ],
  },
];

export type SiteSettings = {
  siteName: string;
  tagline: string;
  announcement: string;
  announcementOn: boolean;
  primary: string;
  secondary: string;
  ink: string;
  sand: string;
  fontDisplay: string;
  fontBody: string;
  motion: boolean;
  whatsapp: string;
  email: string;
  phone: string;
  address: string;
  facebook: string;
  tiktok: string;
  instagram: string;
  heroTitle: string;
  heroSubtitle: string;
  termsUpdatedAt: string;
  privacyUpdatedAt: string;
  googleVerification: string;
  /** problem-photo retention in days (admin controlled) */
  attachmentTtlDays: number;
  /** developer credit link in footer */
  developerUrl: string;
  /** footer brand description (owner controlled) */
  footerBrandText: string;
  /** footer link groups (owner controlled) */
  footerGroups: FooterGroup[];
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "حِرفتي",
  tagline: "سوق ودليل الحرفيين في مصر",
  announcement:
    "دليل وسوق الحرفيين الموثّقين في مصر — اطلب خدمة واستقبل عروض أسعار وقارن قبل ما تختار",
  announcementOn: true,
  primary: "#d52531",
  secondary: "#1f6f6b",
  ink: "#242426",
  sand: "#faf9f6",
  fontDisplay: "reem",
  fontBody: "plex",
  motion: true,
  whatsapp: "",
  email: "",
  phone: "",
  address: "القاهرة، مصر",
  facebook: "",
  tiktok: "",
  instagram: "",
  heroTitle: "لاقي حرفي شاطر؟ لقيناهولك",
  heroSubtitle:
    "كل أصحاب الحرف الموثّقين في مصر في مكان واحد. ابحث بالتخصص والمحافظة والمنطقة، قارن الأسعار والتقييمات، أو اطلب عرض سعر بضغطة.",
  termsUpdatedAt: "2026-01-05",
  privacyUpdatedAt: "2026-01-05",
  googleVerification: "",
  attachmentTtlDays: 14,
  developerUrl: "https://sayed-hasan-iesa.vercel.app/",
  footerBrandText:
    "منصّة مصرية بتجمع أصحاب الصنعة والعملاء في مكان واحد. حرفة مناسبة لكل شغلانة.",
  footerGroups: DEFAULT_FOOTER_GROUPS,
};

function normalizeFooterGroups(value: unknown): FooterGroup[] {
  if (!Array.isArray(value)) return DEFAULT_FOOTER_GROUPS;
  const groups = value
    .map((g) => {
      if (!g || typeof g !== "object") return null;
      const title = String((g as { title?: unknown }).title ?? "").trim();
      const rawLinks = (g as { links?: unknown }).links;
      if (!title || !Array.isArray(rawLinks)) return null;
      const links = rawLinks
        .map((l): FooterLink | null => {
          if (!Array.isArray(l) || l.length < 2) return null;
          const label = String(l[0] ?? "").trim();
          const href = String(l[1] ?? "").trim();
          return label && href ? [label, href] : null;
        })
        .filter((l): l is FooterLink => !!l);
      return links.length ? { title, links } : null;
    })
    .filter((g): g is FooterGroup => !!g);
  return groups.length ? groups : DEFAULT_FOOTER_GROUPS;
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await db.select().from(siteSettings);
    const map: Record<string, unknown> = {};
    for (const row of rows) map[row.key] = row.value;
    const base = typeof map.site === "object" && map.site !== null ? (map.site as Record<string, unknown>) : {};
    const merged = { ...DEFAULT_SETTINGS, ...base, ...(map as Partial<SiteSettings>) } as SiteSettings & {
      footerGroups?: unknown;
    };
    return {
      ...merged,
      developerUrl: "https://sayed-hasan-iesa.vercel.app/",
      footerBrandText:
        typeof merged.footerBrandText === "string" && merged.footerBrandText.trim()
          ? merged.footerBrandText
          : DEFAULT_SETTINGS.footerBrandText,
      footerGroups: normalizeFooterGroups(merged.footerGroups),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
});
