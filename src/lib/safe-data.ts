/**
 * Fail-soft wrappers for public pages: a database outage or a not-yet-installed
 * schema renders empty states instead of the global error screen.
 */
import * as data from "@/lib/data";
import { circuitOpen, recordFailure, recordSuccess } from "@/lib/circuit";
import { notifCached } from "@/lib/notif-cache";

function soft<A extends unknown[], R>(label: string, fn: (...args: A) => Promise<R>, fallback: () => R) {
  return async (...args: A): Promise<R> => {
    if (circuitOpen()) return fallback();
    try {
      const value = await fn(...args);
      recordSuccess();
      return value;
    } catch (error) {
      recordFailure();
      console.error(`[data] ${label} unavailable:`, (error as Error)?.message ?? error);
      return fallback();
    }
  };
}

export const getCraftsmen = soft("getCraftsmen", data.getCraftsmen, () => []);
export const getCraftsmenBySlugs = soft("getCraftsmenBySlugs", data.getCraftsmenBySlugs, () => []);
export const getMonthlyChallenge = soft("getMonthlyChallenge", data.getMonthlyChallenge, () => []);
export const getEstimateStats = soft("getEstimateStats", data.getEstimateStats, () => []);
export const getActiveAds = soft("getActiveAds", data.getActiveAds, () => []);
export const getSavedCraftsmen = soft("getSavedCraftsmen", data.getSavedCraftsmen, () => []);
export const getRequestByTracking = soft("getRequestByTracking", data.getRequestByTracking, () => null);
export const getUserNotifications = soft(
  "getUserNotifications",
  (userId: number, limit?: number) =>
    notifCached(userId, `list:${limit ?? ""}`, () => data.getUserNotifications(userId, limit)),
  () => [],
);
export const getUnreadNotificationsCount = soft(
  "getUnreadNotificationsCount",
  (userId: number) => notifCached(userId, "unread", () => data.getUnreadNotificationsCount(userId)),
  () => 0,
);
export { achievementsFor } from "@/lib/data";
