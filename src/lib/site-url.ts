import { headers } from "next/headers";
function origin(value: string | undefined): string | null {
  try {
    const u = new URL(value || "");
    return ["https:", "http:"].includes(u.protocol) &&
      !u.username &&
      !u.password
      ? u.origin
      : null;
  } catch {
    return null;
  }
}
const configured = origin(process.env.NEXT_PUBLIC_SITE_URL);
export const FALLBACK_SITE_URL = configured || "https://herfatyspace.vercel.app";
/** Production origin takes precedence; default to the actual, validated preview origin. */
export async function getSiteUrl() {
  if (configured) return configured;
  try {
    const h = await headers();
    const host = (h.get("x-forwarded-host") || h.get("host") || "")
      .split(",")[0]
      .trim();
    if (!host || host.length > 255 || !/^[a-z0-9.\[\]:-]+$/i.test(host))
      return FALLBACK_SITE_URL;
    const proto = (h.get("x-forwarded-proto") || "").split(",")[0].trim();
    const scheme =
      proto === "http" || proto === "https"
        ? proto
        : /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
          ? "http"
          : "https";
    return origin(`${scheme}://${host}`) || FALLBACK_SITE_URL;
  } catch {
    return FALLBACK_SITE_URL;
  }
}
