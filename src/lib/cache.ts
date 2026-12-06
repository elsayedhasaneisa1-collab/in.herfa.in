import { unstable_cache as nextCache } from "next/cache";
import brand from "@/config/brand.json";
// Never serve directory rows cached before the cleanup/identity release.
const unstable_cache: typeof nextCache = (read,keys,opts)=>nextCache(read,[brand.version,...(keys??[])],opts);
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

/**
 * Fail-soft: if the database is unreachable or not set up yet, public pages
 * render with empty data instead of the error screen ("حدث خطأ مؤقت").
 */
async function soft<T>(label: string, read: () => Promise<T>, fallback: T): Promise<T> {
  if (circuitOpen()) return fallback;
  try {
    const value = await read();
    recordSuccess();
    return value;
  } catch (error) {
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
    { revalidate: 60, tags: ["plans"] },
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
    { revalidate: 60, tags: ["taxonomy"] },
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
    { revalidate: 45, tags: ["ads"] },
  )(),
    [] as Arr<typeof rawGetActiveAds>,
  );

export const cachedSettings = () =>
  soft(
    "cachedSettings",
    () =>
      unstable_cache(() => rawGetSettings(), ["settings"], {
    revalidate: 60,
    tags: ["settings"],
  })(),
    DEFAULT_SETTINGS,
  );

export const cachedStats = () =>
  soft(
    "cachedStats",
    () =>
      unstable_cache(() => rawGetPlatformStats(), ["stats"], {
    revalidate: 60,
    tags: ["stats"],
  })(),
    { craftsmen: 0, reviews: 0, services: 0, requests: 0, cities: 0, citiesList: [] as string[], rating: 0 } as Arr<typeof rawGetPlatformStats>,
  );

export const cachedTopRated = (limit: number) =>
  soft(
    "cachedTopRated",
    () =>
      unstable_cache(() => rawGetTopRated(limit), ["top", String(limit)], {
    revalidate: 60,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetTopRated>,
  );

export const cachedRecent = (limit: number) =>
  soft(
    "cachedRecent",
    () =>
      unstable_cache(() => rawGetRecentCraftsmen(limit), ["recent", String(limit)], {
    revalidate: 60,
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
    revalidate: 60,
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
    { revalidate: 20, tags: ["directory"] },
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
    { revalidate: 30, tags: ["directory"] },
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
    { revalidate: 15, tags: ["requests"] },
  )(),
    [] as Arr<typeof rawGetOpenMarketplaceRequests>,
  );

export const cachedCraftsman = (slug: string) =>
  soft(
    "cachedCraftsman",
    () =>
      unstable_cache(() => rawGetCraftsmanBySlug(slug), ["craftsman", slug], {
    revalidate: 60,
    tags: ["directory"],
  })(),
    null as Arr<typeof rawGetCraftsmanBySlug>,
  );

export const cachedServices = (id: number) =>
  soft(
    "cachedServices",
    () =>
      unstable_cache(() => rawGetCraftsmanServices(id), ["services", String(id)], {
    revalidate: 60,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetCraftsmanServices>,
  );

export const cachedGallery = (id: number) =>
  soft(
    "cachedGallery",
    () =>
      unstable_cache(() => rawGetCraftsmanGallery(id), ["gallery", String(id)], {
    revalidate: 60,
    tags: ["directory"],
  })(),
    [] as Arr<typeof rawGetCraftsmanGallery>,
  );

export const cachedReviews = (id: number) =>
  soft(
    "cachedReviews",
    () =>
      unstable_cache(() => rawGetCraftsmanReviews(id), ["creviews", String(id)], {
    revalidate: 30,
    tags: ["reviews"],
  })(),
    [] as Arr<typeof rawGetCraftsmanReviews>,
  );

export const cachedCardDesign = (id: number) =>
  soft(
    "cachedCardDesign",
    () =>
      unstable_cache(() => rawGetCardDesign(id), ["carddesign", String(id)], {
    revalidate: 60,
    tags: ["directory"],
  })(),
    null as unknown as Arr<typeof rawGetCardDesign>,
  );
