/** The official production origin of the platform. */
export const PRODUCTION_SITE_URL = "https://herfatyspace.vercel.app";

function origin(value: string | undefined): string | null {
  try {
    const u = new URL(value || "");
    return u.protocol === "https:" && !u.username && !u.password ? u.origin : null;
  } catch {
    return null;
  }
}

/** Canonical HTTPS origin (an explicit HTTPS override is honoured, else production). */
function hostOrigin(host: string | undefined): string | null {
  return host ? origin(`https://${host.replace(/^https?:\/\//, "")}`) : null;
}

/**
 * Resolved automatically: NEXT_PUBLIC_SITE_URL → Vercel production domain (your custom
 * domain once attached) → official URL. Inlined at build time, so client components such
 * as the business card print the same domain as the server.
 */
export const SITE_URL =
  origin(process.env.NEXT_PUBLIC_SITE_URL) ||
  hostOrigin(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL) ||
  PRODUCTION_SITE_URL;
export const SITE_HOST = new URL(SITE_URL).host;
export const FALLBACK_SITE_URL = SITE_URL;

/** Always resolve to the HTTPS production origin so metadata, sitemap and cookies agree. */
export async function getSiteUrl() {
  return SITE_URL;
}
