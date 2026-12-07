/** Central design tokens for the platform: crafts, governorates, coordinates, statuses, card templates. */

import catalogue from "@/config/crafts.json";
import egypt from "@/config/egypt.json";

/** Source of truth: edit src/config/crafts.json, then redeploy. No DB sync. */
export type CraftDefinition = {id:number;slug:string;key:string;label:string;icon:string;description:string;photo:string;active:boolean;illustration?:string};
export const CRAFT_CATALOGUE:CraftDefinition[] = catalogue;
export const CRAFTS = CRAFT_CATALOGUE.filter((craft) => craft.active !== false);

export type GovernorateEntry = {
  governorate: string;
  lat: number;
  lng: number;
  areas: string[];
};

/**
 * All 27 Egyptian governorates with their cities/districts.
 * Source of truth: src/config/egypt.json (governorate = `craftsmen.city`, city = `craftsmen.area`).
 */
export const GOVERNORATES_SEED: GovernorateEntry[] = egypt as GovernorateEntry[];

export const CITIES = GOVERNORATES_SEED.map((g) => g.governorate);

/** Cities/districts of one governorate (empty array when unknown). */
export function citiesOf(governorate: string): string[] {
  return GOVERNORATES_SEED.find((g) => g.governorate === governorate)?.areas ?? [];
}

export function isKnownGovernorate(value: string): boolean {
  return GOVERNORATES_SEED.some((g) => g.governorate === value);
}

export const WEEK_DAYS = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
] as const;

export const REQUEST_STATUS_MAP: Record<string, { label: string; tone: string }> = {
  open: { label: "مفتوح للعروض", tone: "border-teal/40 bg-teal/10 text-teal" },
  quoted: { label: "وصلت عروض أسعار", tone: "border-gold/50 bg-gold/15 text-ink" },
  accepted: { label: "تم اختيار الحرفي", tone: "border-clay/40 bg-clay/10 text-clay" },
  in_progress: { label: "جاري التنفيذ", tone: "border-clay/50 bg-clay/15 text-clay" },
  completed: { label: "تم التنفيذ", tone: "border-olive/40 bg-olive/10 text-olive" },
  cancelled: { label: "ملغي", tone: "border-ink/20 bg-ink/5 text-ink-3" },
};

export const REPORT_REASONS = [
  "حساب وهمي أو بيانات غير حقيقية",
  "رقم تليفون لا يخص صاحب الحرفة",
  "سلوك غير لائق أو احتيال",
  "أسعار مخالفة لما تم الاتفاق عليه",
  "صور أعمال مسروقة",
  "تقييم مزيف",
] as const;

export const PLAN_CATEGORIES = [
  { key: "craftsman", label: "باقات الحرفيين" },
  { key: "featured", label: "الظهور المميز في النتائج" },
  { key: "company", label: "الشركات ومؤسسات الصيانة" },
] as const;

export const AD_PLACEMENTS = [
  { key: "home", label: "الصفحة الرئيسية" },
  { key: "directory", label: "دليل الحرفيين" },
  { key: "marketplace", label: "سوق الطلبات والخدمات" },
] as const;

export const CARD_TEMPLATES = [
  { key: "atelier", label: "أتولييه", hint: "ورقي دافي بزخرفة خفيفة" },
  { key: "night", label: "ليلي", hint: "داكن بلمسة ذهبية" },
  { key: "sticker", label: "ستيكر", hint: "ملصق جريء بألوان قوية" },
  { key: "minimal", label: "مينمال", hint: "سطر واحد نظيف" },
] as const;

export const CARD_PALETTES = [
  { key: "clay", label: "طين", bgStart: "#1b1611", bgEnd: "#2e2418", accent: "#e0714c", text: "#f7f2e8" },
  { key: "olive", label: "زيتوني", bgStart: "#16201a", bgEnd: "#223227", accent: "#b8c46a", text: "#f2f5ea" },
  { key: "desert", label: "صحراء", bgStart: "#f4e7d3", bgEnd: "#e4c9a6", accent: "#a2432c", text: "#2a1d14" },
  { key: "indigo", label: "نيلي", bgStart: "#101a2e", bgEnd: "#1c2c4a", accent: "#6ea8fe", text: "#eef3ff" },
  { key: "mono", label: "أبيض وأسود", bgStart: "#f6f3ee", bgEnd: "#e7e0d4", accent: "#17140f", text: "#17140f" },
  { key: "gold", label: "ذهبي", bgStart: "#241a08", bgEnd: "#4a3410", accent: "#e5b45a", text: "#fdf3dd" },
] as const;

export const CARD_FONTS = [
  { key: "reem", label: "ريم كوفي", family: '"Reem Kufi", "IBM Plex Sans Arabic", sans-serif' },
  { key: "plex", label: "بلكس عربي", family: '"IBM Plex Sans Arabic", "Tajawal", sans-serif' },
  { key: "tajawal", label: "تجوال", family: '"Tajawal", "IBM Plex Sans Arabic", sans-serif' },
] as const;

export const CARD_PATTERNS = [
  { key: "dots", label: "نقط" },
  { key: "grid", label: "شبكة" },
  { key: "arc", label: "أقواس" },
  { key: "none", label: "نظيف" },
] as const;

export const CARD_ICONS = [
  { key: "hammer", label: "مطرقة" },
  { key: "wrench", label: "مفتاح" },
  { key: "drop", label: "قطرة" },
  { key: "plug", label: "فيشة" },
  { key: "snowflake", label: "ثلجة" },
  { key: "roller", label: "دهان" },
  { key: "scissors", label: "مقص" },
  { key: "anvil", label: "سندان" },
  { key: "tile", label: "بلاط" },
  { key: "sparkles", label: "لمعة" },
  { key: "tools", label: "عدّة" },
  { key: "leaf", label: "ورقة" },
] as const;

export const BADGES = [
  { key: "verified", label: "موثّق", icon: "shield", hint: "تم التحقق من الهوية والشغل" },
  { key: "top", label: "الأعلى تقييماً", icon: "crown", hint: "من أعلى 10% تقييماً على المنصة" },
  { key: "fast", label: "رد سريع", icon: "zap", hint: "يرد على العملاء خلال ساعة" },
  { key: "pro", label: "محترف معتمد", icon: "medal", hint: "أكثر من 100 طلب مكتمل" },
] as const;

export function craftIcon(craft: string) {
  return CRAFTS.find((c) => c.key === craft)?.icon ?? "tools";
}

export function craftPhoto(craft: string) {
  return CRAFTS.find((c) => c.key === craft)?.photo ?? "/images/crafts/craft-1.jpg";
}

export function paletteByKey(key: string) {
  return (
    CARD_PALETTES.find((p) => p.key === key) ?? {
      key,
      label: key,
      bgStart: "#1b1611",
      bgEnd: "#2e2418",
      accent: "#e0714c",
      text: "#f7f2e8",
    }
  );
}

export function fontByKey(key: string) {
  return CARD_FONTS.find((f) => f.key === key) ?? CARD_FONTS[0];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function cityCoords(city: string) {
  const found = GOVERNORATES_SEED.find((g) => g.governorate === city);
  return found ? { lat: found.lat, lng: found.lng } : { lat: 30.0444, lng: 31.2357 };
}

/* ------------------------------------------------------------------ */
/* Brand default portraits                                             */
/* ------------------------------------------------------------------ */

/**
 * Default PNG portrait per craft (generated by scripts/make-avatars.mjs in the brand palette).
 * A craftsman with no uploaded photo still gets a deliberate, on-brand picture — and the craft
 * glyph makes the card readable at a glance.
 */
const CRAFT_AVATARS: Record<string, string> = {
  carpentry: "/images/avatars/craft-carpentry.png",
  plumbing: "/images/avatars/craft-plumbing.png",
  electrical: "/images/avatars/craft-electrical.png",
  painting: "/images/avatars/craft-painting.png",
  "air-conditioning": "/images/avatars/craft-air-conditioning.png",
  metalwork: "/images/avatars/craft-metalwork.png",
  tailoring: "/images/avatars/craft-tailoring.png",
  appliances: "/images/avatars/craft-appliances.png",
  tiling: "/images/avatars/craft-tiling.png",
  cleaning: "/images/avatars/craft-cleaning.png",
};

export const DEFAULT_MEMBER_AVATAR = "/images/avatars/member.png";
export const DEFAULT_TEAM_AVATAR = "/images/avatars/team.png";

/** Match the catalogue entry whose key/label appears in the craftsman's craft string. */
export function defaultCraftAvatar(craft: string | null | undefined): string {
  const value = String(craft ?? "").trim();
  if (!value) return DEFAULT_MEMBER_AVATAR;
  const hit = CRAFT_CATALOGUE.find(
    (item) => value.includes(item.key) || value.includes(item.label) || value.includes(item.slug),
  );
  return hit ? CRAFT_AVATARS[hit.slug] ?? DEFAULT_MEMBER_AVATAR : DEFAULT_MEMBER_AVATAR;
}

/** True when the account's plan grants a custom profile picture (paid plans). */
export function planAllowsCustomAvatar(plan: { price: number } | null | undefined) {
  return Boolean(plan && plan.price > 0);
}
