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
  // Pick whichever ink gives the higher WCAG contrast (the old 0.45 cut-off put light text
  // on mid-tone accents such as gold/terracotta at ~2:1).
  const lum = (h: string) => {
    const v = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return ratio(luminance, lum("#17140f")) >= ratio(luminance, lum("#f7f2e8")) ? "#17140f" : "#f7f2e8";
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

const VIDEO_EXT = /\.(mp4|webm|ogv|m4v)(\?|#|$)/i;

/**
 * Ambient cover videos: https (or a same-origin path), a real video file, no credentials,
 * and never a data:/blob:/javascript: URL. Anything else is rejected before it reaches the DB.
 */
export function isSafeVideoUrl(raw: string): boolean {
  const value = String(raw ?? "").trim();
  if (!value) return true; // empty = no video cover
  if (value.length > 500) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && VIDEO_EXT.test(value);
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
    return VIDEO_EXT.test(u.pathname + u.search + u.hash);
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

/* --------------------------- request hardening --------------------------- */

/**
 * CSRF guard for state-changing API routes: the browser sends Origin, and it
 * must match the host that served the request. Cross-site form/fetch posts to
 * our API are rejected before touching the database.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Non-browser clients don't send Origin; other guards (session + rate limit)
    // still apply. Server actions are protected by Next's own action tokens.
    return true;
  }
  try {
    const originHost = new URL(origin).host;
    const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwarded || request.headers.get("host") || "";
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}

/** Generic outward-facing messages — never leak internal error details. */
export const SAFE_ERRORS = {
  generic: "حدث خطأ مؤقت. حاول تاني بعد لحظات.",
  unauthorized: "لازم تسجّل الدخول الأول.",
  forbidden: "مالكش صلاحية للعملية دي.",
  invalid: "البيانات المرسلة مش صحيحة.",
  rate: "محاولات كتير — استنى شوية وحاول تاني.",
  notFound: "العنصر المطلوب مش موجود.",
} as const;

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/** Only raster images are accepted; executables/SVG/HTML are refused. */
export function isAllowedImageDataUrl(value: string, maxBytes = 4_000_000) {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value ?? "");
  if (!match) return null;
  const approxBytes = Math.floor((match[2].length * 3) / 4);
  if (approxBytes > maxBytes) return null;
  return { mime: `image/${match[1] === "jpg" ? "jpeg" : match[1]}`, approxBytes };
}

/** Wallet numbers are digits only, 8–20 chars (no spaces/letters). */
export function normalizeWalletNumber(value: string) {
  const digits = (value ?? "").replace(/[^\d]/g, "").slice(0, 20);
  return digits.length >= 8 ? digits : null;
}

/** Never expose a full wallet number to unprivileged views. */
export function maskWalletNumber(value: string) {
  const digits = (value ?? "").replace(/[^\d]/g, "");
  if (digits.length < 4) return "••••";
  return `${"•".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

/** Internal error codes stored in the security log, never shown to users. */
export function errorCode(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, 300);
}

/**
 * Render-time guard for any image URL that reaches an <img src> or an <a href>: same-origin paths,
 * https URLs and inline data:image only. javascript:, data:text/html, protocol-relative //evil,
 * file: … become "" so the caller can skip the element — defence in depth even if a row was written
 * by hand. Inline images are uploaded photos (100 KB – several MB of base64), so links are capped at
 * 2000 chars but data:image values only by size.
 */
export function safeImageUrl(raw: unknown): string {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return "";
  if (/^data:image\/(jpeg|jpg|png|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/i.test(value)) return value.length <= 12_000_000 ? value : "";
  if (value.length > 2000 || value.startsWith("//")) return "";
  if (value.startsWith("/")) return value;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password ? u.toString() : "";
  } catch {
    return "";
  }
}
