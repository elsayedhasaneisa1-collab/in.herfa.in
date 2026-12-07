import { unstable_cache as nextCache } from "next/cache";
import brand from "@/config/brand.json";
/**
 * Strong, Supabase-friendly cache (3 layers):
 *  1) Next Data Cache (shared across instances on Vercel) with long TTLs — every write path
 *     calls revalidateTag(...), so long TTLs never mean stale content after an edit.
 *  2) Circuit-aware reads: when the DB circuit is open, cache MISSES fail fast instead of
 *     piling onto PostgreSQL; cache HITS keep serving normally.
 *  3) Per-instance "last good" memory (stale-if-error): if the DB is down or slow, visitors
 *     get the last successful result instead of an empty page.
 * Keys are versioned by brand.version so rows cached before an identity release are never served.
 */
class CircuitOpenError extends Error {}
const LAST_GOOD_MAX = 400;
const lastGood = new Map<string, unknown>();
function remember(key: string, value: unknown) {
  if (lastGood.size >= LAST_GOOD_MAX) lastGood.delete(lastGood.keys().next().value as string);
  lastGood.delete(key);
  lastGood.set(key, value);
}
/** Global TTL multiplier (env CACHE_TTL_SCALE, e.g. 0.5 or 2); bounded for safety. */
const TTL_SCALE = Math.min(4, Math.max(0.25, Number(process.env.CACHE_TTL_SCALE ?? 1) || 1));

const unstable_cache: typeof nextCache = (read, keys, opts) => {
  const allKeys = [brand.version, ...(keys ?? [])];
  const id = allKeys.join("|");
  const guarded = (async (...args: unknown[]) => {
    if (circuitOpen()) throw new CircuitOpenError("db circuit open");
    return (read as (...a: unknown[]) => Promise<unknown>)(...args);
  }) as typeof read;
  const ttl = typeof opts?.revalidate === "number" ? Math.round(opts.revalidate * TTL_SCALE) : opts?.revalidate;
  const cached = nextCache(guarded, allKeys, { ...opts, revalidate: ttl });
  return (async (...args: unknown[]) => {
    try {
      const value = await (cached as (...a: unknown[]) => Promise<unknown>)(...args);
      remember(id, value);
      return value;
    } catch (error) {
      if (lastGood.has(id)) return lastGood.get(id); // stale-if-error
      throw error;
    }
  }) as typeof cached;
};
import {
  getActiveAds as rawGetActiveAds,
  getCardDesign as rawGetCardDesign,
  getCraftsmanBySlug as rawGetCraftsmanBySlug,
  getCraftsmanGallery as rawGetCraftsmanGallery,
  getCraftsmanReviews as rawGetCraftsmanReviews,
  getCraftsmanServices as rawGetCraftsmanServices,
  getCraftsmen as rawGetCraftsmen,
  getLatestReviews as rawGetLatestReviews,
  getLocations as rawGetLocations,
  getMarketplaceServices as rawGetMarketplaceServices,
  getOpenMarketplaceRequests as rawGetOpenMarketplaceRequests,
  getPlans as rawGetPlans,
  getPlatformStats as rawGetPlatformStats,
  getRecentCraftsmen as rawGetRecentCraftsmen,
  getRecentWorks as rawGetRecentWorks,
  getSpecialties as rawGetSpecialties,
  getTopRated as rawGetTopRated,
  type DirectoryFilters,
} from "@/lib/data";
import { DEFAULT_SETTINGS, getSettings as rawGetSettings } from "@/lib/settings";
import { circuitOpen, recordFailure, recordSuccess } from "@/lib/circuit";
import { listJobs, listProducts } from "@/lib/store";

/**
 * Fail-soft: if the database is unreachable or not set up yet, public pages
 * render with empty data instead of the error screen ("حدث خطأ مؤقت").
 */
async function soft<T>(label: string, read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    const value = await read();
    if (!circuitOpen()) recordSuccess();
    return value;
  } catch (error) {
    if (error instanceof CircuitOpenError) return fallback;
    recordFailure();
    console.error(`[data] ${label} unavailable:`, (error as Error)?.message ?? error);
    return fallback;
  }
}
type Arr<F extends (...a: never[]) => Promise<unknown>> = Awaited<ReturnType<F>>;

/* Public, non-personal data is cached briefly so peak traffic hits the cache,
   not PostgreSQL. Personal dashboard/customer data is never cached here. */

export const cachedPlans = (onlyActive = true) =>
  soft(
    "cachedPlans",
    () =>
      unstable_cache(
    () => rawGetPlans(onlyActive),
    ["plans", String(onlyActive)],
    { revalidate: 3600, tags: ["plans"] },
  )(),
    [] as Arr<typeof rawGetPlans>,
  );

export const cachedSpecialties = rawGetSpecialties;

export const cachedLocations = (onlyActive = true) =>
  soft(
    "cachedLocations",
    () =>
      unstable_cache(
    () => rawGetLocations(onlyActive),
    ["locations", String(onlyActive)],
    { revalidate: 3600, tags: ["taxonomy"] },
  )(),
    [] as Arr<typeof rawGetLocations>,
  );

export const cachedAds = (placement?: string, limit = 4) =>
  soft(
    "cachedAds",
    () =>
      unstable_cache(
    () => rawGetActiveAds(placement, limit),
    ["ads", placement ?? "all", String(limit)],
    { revalidate: 300, tags: ["ads"] },
  )(),
    [] as Arr<typeof rawGetActiveAds>,
  );

export const cachedSettings = () =>
  soft(
    "cachedSettings",
    () =>
      unstable_cache(() => rawGetSettings(), ["settings"], {
    revalidate: 600,
    tags: ["settings"],
  })(),
    DEFAULT_SETTINGS,
  );

export const cachedStats = () =>
  soft(
    "cachedStats",
    () =>
      unstable_cache(() => rawGetPlatformStats(), ["stats"], {
    revalidate: 300,
    tags: ["stats"],
  })(),
    { craftsmen: 0, reviews: 0, services: 0, requests: 0, cities: 0, citiesList: [] as string[], rating: 0 } as Arr<typeof rawGetPlatformStats>,
  );

export const cachedTopRated = (limit: number) =>
  soft(
    "cachedTopRated",
    () =>
      unstable_cache(() => rawGetTopRated(limit), ["top", String(limit)], {
    revalidate: 600,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetTopRated>,
  );

export const cachedRecent = (limit: number) =>
  soft(
    "cachedRecent",
    () =>
      unstable_cache(() => rawGetRecentCraftsmen(limit), ["recent", String(limit)], {
    revalidate: 600,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetRecentCraftsmen>,
  );

export const cachedRecentWorks = (limit: number) =>
  soft(
    "cachedRecentWorks",
    () =>
      unstable_cache(() => rawGetRecentWorks(limit), ["works", String(limit)], {
    revalidate: 120,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetRecentWorks>,
  );

export const cachedLatestReviews = (limit: number) =>
  soft(
    "cachedLatestReviews",
    () =>
      unstable_cache(() => rawGetLatestReviews(limit), ["reviews", String(limit)], {
    revalidate: 300,
    tags: ["reviews"],
  })(),
    [] as Arr<typeof rawGetLatestReviews>,
  );

export const cachedDirectory = (filters: DirectoryFilters) =>
  soft(
    "cachedDirectory",
    () =>
      unstable_cache(
    () => rawGetCraftsmen(filters),
    ["directory", JSON.stringify(filters)],
    { revalidate: 180, tags: ["directory"] },
  )(),
    [] as Arr<typeof rawGetCraftsmen>,
  );

export const cachedMarketplaceServices = (filters: {
  q?: string;
  craft?: string;
  city?: string;
  limit?: number;
}) =>
  soft(
    "cachedMarketplaceServices",
    () =>
      unstable_cache(
    () => rawGetMarketplaceServices(filters),
    ["mkt-services", JSON.stringify(filters)],
    { revalidate: 180, tags: ["directory"] },
  )(),
    [] as Arr<typeof rawGetMarketplaceServices>,
  );

export const cachedOpenRequests = (filters: { craft?: string; city?: string; limit?: number } = {}) =>
  soft(
    "cachedOpenRequests",
    () =>
      unstable_cache(
    () => rawGetOpenMarketplaceRequests(filters),
    ["open-requests", JSON.stringify(filters)],
    { revalidate: 60, tags: ["requests"] },
  )(),
    [] as Arr<typeof rawGetOpenMarketplaceRequests>,
  );

export const cachedCraftsman = (slug: string) =>
  soft(
    "cachedCraftsman",
    () =>
      unstable_cache(() => rawGetCraftsmanBySlug(slug), ["craftsman", slug], {
    revalidate: 600,
    tags: ["directory"],
  })(),
    null as Arr<typeof rawGetCraftsmanBySlug>,
  );

export const cachedServices = (id: number) =>
  soft(
    "cachedServices",
    () =>
      unstable_cache(() => rawGetCraftsmanServices(id), ["services", String(id)], {
    revalidate: 600,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetCraftsmanServices>,
  );

export const cachedGallery = (id: number) =>
  soft(
    "cachedGallery",
    () =>
      unstable_cache(() => rawGetCraftsmanGallery(id), ["gallery", String(id)], {
    revalidate: 600,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetCraftsmanGallery>,
  );

export const cachedReviews = (id: number) =>
  soft(
    "cachedReviews",
    () =>
      unstable_cache(() => rawGetCraftsmanReviews(id), ["creviews", String(id)], {
    revalidate: 300,
    tags: ["reviews"],
  })(),
    [] as Arr<typeof rawGetCraftsmanReviews>,
  );

export const cachedCardDesign = (id: number) =>
  soft(
    "cachedCardDesign",
    () =>
      unstable_cache(() => rawGetCardDesign(id), ["carddesign", String(id)], {
    revalidate: 600,
    tags: ["directory"],
  })(),
    null as unknown as Arr<typeof rawGetCardDesign>,
  );

/* ------------------------------------------------------------------ */
/* Members' store + jobs board (homepage showcase)                      */
/* ------------------------------------------------------------------ */

type JobRow = Awaited<ReturnType<typeof listJobs>>[number];
export type JobBoard = { seeking: JobRow[]; hiring: JobRow[] };

/** Latest store products for the homepage — one cached, bounded query. */
export const cachedShopProducts = (limit = 6) =>
  soft(
    "cachedShopProducts",
    () =>
      unstable_cache(() => listProducts({ limit }), ["shop-home", String(limit)], {
        revalidate: 60,
        tags: ["market"],
      })(),
    [] as Awaited<ReturnType<typeof listProducts>>,
  );

/** People looking for work + craftsmen wanted, five of each, cached for a minute. */
export const cachedJobBoard = (limit = 5) =>
  soft(
    "cachedJobBoard",
    () =>
      unstable_cache(async () => {
        const [seeking, hiring] = await Promise.all([listJobs("seeking"), listJobs("hiring")]);
        return { seeking: seeking.slice(0, limit), hiring: hiring.slice(0, limit) };
      }, ["jobs-home", String(limit)], { revalidate: 60, tags: ["market"] })(),
    { seeking: [], hiring: [] } as JobBoard,
  );
