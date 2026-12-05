import { headers } from "next/headers";

/**
 * Canonical origin for metadata / JSON-LD / OG URLs.
 *
 * Priority:
 *  1. NEXT_PUBLIC_SITE_URL (explicit production domain)
 *  2. the current request host (so previews/staging emit correct absolute URLs)
 *  3. the brand fallback domain
 */
const CONFIGURED = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ?? "";

export const FALLBACK_SITE_URL = CONFIGURED || "https://hirfati.eg";

export async function getSiteUrl(): Promise<string> {
  if (CONFIGURED) return FALLBACK_SITE_URL;
  try {
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
    if (!host) return FALLBACK_SITE_URL;
    const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0].trim();
    const proto = forwardedProto || (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) ? "http" : "https");
    return `${proto}://${host}`;
  } catch {
    return FALLBACK_SITE_URL;
  }
}
