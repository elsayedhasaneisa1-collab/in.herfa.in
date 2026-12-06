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
  getSpecialties as rawGetSpecialties,
  getTopRated as rawGetTopRated,
  type DirectoryFilters,
} from "@/lib/data";
import { getSettings as rawGetSettings } from "@/lib/settings";

/* Public, non-personal data is cached briefly so peak traffic hits the cache,
   not PostgreSQL. Personal dashboard/customer data is never cached here. */

export const cachedPlans = (onlyActive = true) =>
  unstable_cache(
    () => rawGetPlans(onlyActive),
    ["plans", String(onlyActive)],
    { revalidate: 60, tags: ["plans"] },
  )();

export const cachedSpecialties = rawGetSpecialties;

export const cachedLocations = (onlyActive = true) =>
  unstable_cache(
    () => rawGetLocations(onlyActive),
    ["locations", String(onlyActive)],
    { revalidate: 60, tags: ["taxonomy"] },
  )();

export const cachedAds = (placement?: string, limit = 4) =>
  unstable_cache(
    () => rawGetActiveAds(placement, limit),
    ["ads", placement ?? "all", String(limit)],
    { revalidate: 45, tags: ["ads"] },
  )();

export const cachedSettings = () =>
  unstable_cache(() => rawGetSettings(), ["settings"], {
    revalidate: 60,
    tags: ["settings"],
  })();

export const cachedStats = () =>
  unstable_cache(() => rawGetPlatformStats(), ["stats"], {
    revalidate: 60,
    tags: ["stats"],
  })();

export const cachedTopRated = (limit: number) =>
  unstable_cache(() => rawGetTopRated(limit), ["top", String(limit)], {
    revalidate: 60,
    tags: ["directory"],
  })();

export const cachedRecent = (limit: number) =>
  unstable_cache(() => rawGetRecentCraftsmen(limit), ["recent", String(limit)], {
    revalidate: 60,
    tags: ["directory"],
  })();

export const cachedLatestReviews = (limit: number) =>
  unstable_cache(() => rawGetLatestReviews(limit), ["reviews", String(limit)], {
    revalidate: 60,
    tags: ["reviews"],
  })();

export const cachedDirectory = (filters: DirectoryFilters) =>
  unstable_cache(
    () => rawGetCraftsmen(filters),
    ["directory", JSON.stringify(filters)],
    { revalidate: 20, tags: ["directory"] },
  )();

export const cachedMarketplaceServices = (filters: {
  q?: string;
  craft?: string;
  city?: string;
  limit?: number;
}) =>
  unstable_cache(
    () => rawGetMarketplaceServices(filters),
    ["mkt-services", JSON.stringify(filters)],
    { revalidate: 30, tags: ["directory"] },
  )();

export const cachedOpenRequests = (filters: { craft?: string; city?: string; limit?: number } = {}) =>
  unstable_cache(
    () => rawGetOpenMarketplaceRequests(filters),
    ["open-requests", JSON.stringify(filters)],
    { revalidate: 15, tags: ["requests"] },
  )();

export const cachedCraftsman = (slug: string) =>
  unstable_cache(() => rawGetCraftsmanBySlug(slug), ["craftsman", slug], {
    revalidate: 60,
    tags: ["directory"],
  })();

export const cachedServices = (id: number) =>
  unstable_cache(() => rawGetCraftsmanServices(id), ["services", String(id)], {
    revalidate: 60,
    tags: ["directory"],
  })();

export const cachedGallery = (id: number) =>
  unstable_cache(() => rawGetCraftsmanGallery(id), ["gallery", String(id)], {
    revalidate: 60,
    tags: ["directory"],
  })();

export const cachedReviews = (id: number) =>
  unstable_cache(() => rawGetCraftsmanReviews(id), ["creviews", String(id)], {
    revalidate: 30,
    tags: ["reviews"],
  })();

export const cachedCardDesign = (id: number) =>
  unstable_cache(() => rawGetCardDesign(id), ["carddesign", String(id)], {
    revalidate: 60,
    tags: ["directory"],
  })();
