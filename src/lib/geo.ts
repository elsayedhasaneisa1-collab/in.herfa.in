/** Privacy-first geo helpers. Exact craftsman coordinates never leave the
 *  server: public payloads carry coordinates rounded to ~1 km. */

export const SEARCH_RADII = [5, 10, 20, 50] as const;

export function approxCoord(value: number) {
  return Math.round(value * 100) / 100; // ~1.1 km grid
}

export function bearingDeg(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Simplified Egypt outline (lon, lat) for the dependency-free SVG map. */
export const EGYPT_OUTLINE: Array<[number, number]> = [
  [25.0, 31.65],
  [27.0, 31.4],
  [29.0, 30.9],
  [30.4, 31.5],
  [31.9, 31.5],
  [32.6, 31.1],
  [33.6, 31.1],
  [34.2, 31.35],
  [34.9, 29.5],
  [34.3, 27.75],
  [33.2, 28.2],
  [32.6, 29.9],
  [33.8, 26.0],
  [35.5, 23.9],
  [36.9, 22.0],
  [25.0, 22.0],
];

export const EGYPT_BOUNDS = { minLon: 24.4, maxLon: 37.4, minLat: 21.4, maxLat: 32.3 };

export function projectEgypt(lon: number, lat: number, width: number, height: number) {
  const { minLon, maxLon, minLat, maxLat } = EGYPT_BOUNDS;
  return {
    x: ((lon - minLon) / (maxLon - minLon)) * width,
    y: ((maxLat - lat) / (maxLat - minLat)) * height,
  };
}

export function unprojectEgypt(x: number, y: number, width: number, height: number) {
  const { minLon, maxLon, minLat, maxLat } = EGYPT_BOUNDS;
  return {
    lng: Math.round((minLon + (x / width) * (maxLon - minLon)) * 10000) / 10000,
    lat: Math.round((maxLat - (y / height) * (maxLat - minLat)) * 10000) / 10000,
  };
}

export function parseGeoCookie(value?: string | null): { lat: number; lng: number } | null {
  if (!value) return null;
  const [lat, lng] = value.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 21 || lat > 33 || lng < 24 || lng > 38) return null;
  return { lat, lng };
}
