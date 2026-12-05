/** Small shared security / presentation-safety helpers. */

/** Readable text color over an arbitrary brand accent (fixes invisible VIP badges). */
export function contrastText(hex: string): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0");
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance > 0.45 ? "#17140f" : "#f7f2e8";
}

/** Only allow real YouTube links for gallery videos (no arbitrary embeds). */
export function isSafeYoutubeUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be"
    );
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(raw: string): boolean {
  if (raw.startsWith("data:image/")) return true;
  if (raw.startsWith("/images/") || raw.startsWith("/brand/")) return true;
  try {
    const u = new URL(raw);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

const CONTROL_CHARS = new RegExp("[\\u0000-\\u001f\\u007f]", "g");

/** Strip control chars and cap length on free-text input. */
export function sanitizeText(value: string, max = 2000): string {
  return value.replace(CONTROL_CHARS, " ").trim().slice(0, max);
}

/** Escape JSON-LD so user content can never break out of the script tag. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function clientIpFromHeaders(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
