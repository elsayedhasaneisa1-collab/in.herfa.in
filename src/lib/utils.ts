export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Arabic friendly slug: keeps latin letters/digits, strips the rest. */
export function slugify(input: string) {
  const base = input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9؀-ۿ-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "craftsman";
}

export function formatPrice(value: number, period?: string) {
  const amount = new Intl.NumberFormat("ar-EG-u-nu-latn").format(Math.round(value));
  if (period === "year") return `${amount} ج.م / سنة`;
  if (period === "once") return `${amount} ج.م مرة واحدة`;
  return `${amount} ج.م / شهر`;
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("ar-EG-u-nu-latn").format(value);
}

export function ratingValue(tenths: number) {
  return Math.round((tenths / 10) * 10) / 10;
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function timeAgo(date: Date | string) {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "الآن";
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.round(hours / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return formatDate(date);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0] ?? "").join("");
}

export function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function phoneLink(phone: string) {
  const clean = phone.replace(/[^\d+]/g, "");
  return `tel:${clean}`;
}

export function whatsappLink(phone: string, text?: string) {
  const clean = phone.replace(/[^\d]/g, "");
  const base = `https://wa.me/${clean}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function estimateReadingTime(text: string) {
  return Math.max(1, Math.round(text.split(/\s+/).length / 180));
}

/** One-year lookback boundary — kept out of components (pure render rule). */
export function yearAgo() {
  return new Date(Date.now() - 365 * 86_400_000);
}
