import { cache } from "react";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";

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
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "حِرفتي",
  tagline: "سوق ودليل الحرفيين في مصر",
  announcement:
    "دليل وسوق الحرفيين الموثّقين في مصر — اطلب خدمة واستقبل عروض أسعار وقارن قبل ما تختار",
  announcementOn: true,
  primary: "#c8553d",
  secondary: "#1f6f6b",
  ink: "#17140f",
  sand: "#f7f2e8",
  fontDisplay: "reem",
  fontBody: "plex",
  motion: true,
  whatsapp: "201001234567",
  email: "hello@hirfati.eg",
  phone: "01001234567",
  address: "القاهرة، مصر",
  facebook: "https://facebook.com",
  tiktok: "https://tiktok.com",
  instagram: "https://instagram.com",
  heroTitle: "لاقي حرفي شاطر؟ لقيناهولك",
  heroSubtitle:
    "كل أصحاب الحرف الموثّقين في مصر في مكان واحد. ابحث بالتخصص والمحافظة والمنطقة، قارن الأسعار والتقييمات، أو اطلب عرض سعر بضغطة.",
  termsUpdatedAt: "2026-01-05",
  privacyUpdatedAt: "2026-01-05",
  googleVerification: "",
  attachmentTtlDays: 14,
  developerUrl: "",
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await db.select().from(siteSettings);
    const map: Record<string, unknown> = {};
    for (const row of rows) map[row.key] = row.value;
    return { ...DEFAULT_SETTINGS, ...(map as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
});
