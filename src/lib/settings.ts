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
  /** platform profit taken from each product order, in percent (0 = no profit) */
  productProfitPct: number;
  /** how many photos one product may carry */
  productMaxImages: number;
  /** side drawer placement (owner controlled; env DRAWER_SIDE is the default) */
  drawerSide: "left" | "right";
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
  productProfitPct: 10,
  productMaxImages: 6,
  drawerSide: process.env.DRAWER_SIDE?.trim().toLowerCase() === "right" ? "right" : "left",
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await db.select().from(siteSettings);
    const map: Record<string, unknown> = {};
    for (const row of rows) map[row.key] = row.value;
    const base = typeof map.site === "object" && map.site !== null ? map.site : {};
    const merged = { ...DEFAULT_SETTINGS, ...base, ...(map as Partial<SiteSettings>) };
    // Rows saved with the retired red theme defaults follow the classic palette.
    if (merged.primary === "#d52531" || merged.primary === "#d3121b") merged.primary = DEFAULT_SETTINGS.primary;
    if (merged.ink === "#242426") merged.ink = DEFAULT_SETTINGS.ink;
    if (merged.sand === "#faf9f6") merged.sand = DEFAULT_SETTINGS.sand;
    merged.productProfitPct = Math.min(50, Math.max(0, Number(merged.productProfitPct) || 0));
    merged.productMaxImages = Math.min(12, Math.max(1, Number(merged.productMaxImages) || 6));
    if (merged.drawerSide !== "left" && merged.drawerSide !== "right") merged.drawerSide = DEFAULT_SETTINGS.drawerSide;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
});
