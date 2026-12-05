/** Central design tokens for the platform: crafts, governorates, coordinates, statuses, card templates. */

export const CRAFTS = [
  { key: "نجارة", label: "نجارة", icon: "hammer", photo: "/images/crafts/craft-5.jpg" },
  { key: "سباكة", label: "سباكة", icon: "drop", photo: "/images/crafts/craft-2.jpg" },
  { key: "كهرباء", label: "كهرباء", icon: "plug", photo: "/images/crafts/craft-3.jpg" },
  { key: "تكييف وصيانة", label: "تكييف وصيانة", icon: "snowflake", photo: "/images/crafts/craft-1.jpg" },
  { key: "دهان وديكور", label: "دهان وديكور", icon: "roller", photo: "/images/crafts/craft-4.jpg" },
  { key: "خياطة وتفصيل", label: "خياطة وتفصيل", icon: "scissors", photo: "/images/crafts/craft-7.jpg" },
  { key: "حدادة ولحام", label: "حدادة ولحام", icon: "anvil", photo: "/images/crafts/craft-8.jpg" },
  { key: "أجهزة منزلية", label: "أجهزة منزلية", icon: "wrench", photo: "/images/crafts/craft-6.jpg" },
  { key: "سيراميك وبلاط", label: "سيراميك وبلاط", icon: "tile", photo: "/images/crafts/craft-9.jpg" },
  { key: "تنظيف وصيانة", label: "تنظيف وصيانة", icon: "sparkles", photo: "/images/crafts/craft-10.jpg" },
] as const;

export const GOVERNORATES_SEED = [
  {
    governorate: "القاهرة",
    lat: 30.0444,
    lng: 31.2357,
    areas: ["مدينة نصر", "المعادي", "مصر الجديدة", "مدينتي", "التجمع الخامس", "الزيتون", "شبرا", "حلوان"],
  },
  {
    governorate: "الجيزة",
    lat: 30.0131,
    lng: 31.2089,
    areas: ["الهرم", "فيصل", "الدقي", "المهندسين", "الشيخ زايد", "6 أكتوبر", "حدائق الأهرام"],
  },
  {
    governorate: "الإسكندرية",
    lat: 31.2001,
    lng: 29.9187,
    areas: ["سموحة", "سيدي جابر", "ميامي", "المنتزه", "محرم بك", "العجمي", "لوران"],
  },
  {
    governorate: "المنصورة",
    lat: 31.0409,
    lng: 31.3785,
    areas: ["حي الزهور", "المشاية", "توريل", "حي الجامعة", "طلخا"],
  },
  {
    governorate: "طنطا",
    lat: 30.7865,
    lng: 31.0004,
    areas: ["حي السلام", "شارع البحر", "الاستاد", "سيجر", "قحافة"],
  },
  {
    governorate: "الزقازيق",
    lat: 30.5877,
    lng: 31.502,
    areas: ["القومية", "فلل الجامعة", "منشية أباظة", "الحسينية"],
  },
  {
    governorate: "بورسعيد",
    lat: 31.2653,
    lng: 32.3019,
    areas: ["الشرق", "العرب", "الزهور", "بورفؤاد"],
  },
  {
    governorate: "السويس",
    lat: 29.9668,
    lng: 32.5498,
    areas: ["الأربعين", "فيصل", "السويس", "عتاقة"],
  },
  {
    governorate: "الإسماعيلية",
    lat: 30.5965,
    lng: 32.2715,
    areas: ["الشيخ زايد", "حي السلام", "السلطان حسين", "فايد"],
  },
  {
    governorate: "أسيوط",
    lat: 27.1783,
    lng: 31.1859,
    areas: ["فريال", "حي شرق", "حي غرب", "أسيوط الجديدة"],
  },
  {
    governorate: "سوهاج",
    lat: 26.559,
    lng: 31.6957,
    areas: ["مدينة ناصر", "الشهيد", "الكوثر", "أخميم"],
  },
] as const;

export const CITIES = GOVERNORATES_SEED.map((g) => g.governorate);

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
