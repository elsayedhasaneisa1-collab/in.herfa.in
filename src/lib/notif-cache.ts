/**
 * Per-instance micro-cache for the header bell (list + unread count run on every
 * logged-in page view). 10s TTL, bounded size, and explicit invalidation whenever this
 * instance writes or marks notifications — the bell's own polling endpoint stays live.
 */
const TTL_MS = 10_000;
const MAX = 5_000;
const store = new Map<string, { at: number; value: unknown }>();

export async function notifCached<T>(userId: number, kind: string, read: () => Promise<T>): Promise<T> {
  const key = `${userId}:${kind}`;
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T;
  const value = await read();
  if (store.size >= MAX) store.clear();
  store.set(key, { at: Date.now(), value });
  return value;
}

export function forgetNotifications(userIds: number | number[]) {
  for (const id of Array.isArray(userIds) ? userIds : [userIds])
    for (const key of store.keys()) if (key.startsWith(`${id}:`)) store.delete(key);
}
