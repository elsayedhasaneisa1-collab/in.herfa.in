/**
 * Tiny per-instance circuit breaker for the database.
 * After 3 consecutive failures, public reads skip the DB for 15s and serve
 * fallbacks — giving PostgreSQL room to recover instead of piling on retries.
 */
const THRESHOLD = 3;
const COOL_DOWN_MS = 15_000;
let failures = 0;
let openUntil = 0;

export function circuitOpen(): boolean {
  return Date.now() < openUntil;
}
export function recordSuccess(): void {
  failures = 0;
}
export function recordFailure(): void {
  failures += 1;
  if (failures >= THRESHOLD) {
    openUntil = Date.now() + COOL_DOWN_MS;
    failures = 0;
    console.warn(`[db] circuit open for ${COOL_DOWN_MS / 1000}s — serving fallbacks`);
  }
}
