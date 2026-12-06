"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";

export type GMapMarker = {
  id: number | string;
  name: string;
  slug?: string;
  craft?: string;
  lat: number;
  lng: number;
  /** second line inside the info window (distance, count, rating…) */
  label?: string;
};

type MapsNs = any;
declare global {
  interface Window {
    google?: { maps?: MapsNs };
    __hirfatiMaps?: Promise<MapsNs>;
  }
}

const LOAD_TIMEOUT_MS = 12_000;

const PIN = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8.7 1 2 7.7 2 16c0 10.4 13.2 25.4 14.1 26.4.5.6 1.3.6 1.8 0C18.8 41.4 32 26.4 32 16 32 7.7 25.3 1 17 1z" fill="#b84a32" stroke="#fff7f0" stroke-width="2"/><circle cx="17" cy="16" r="6" fill="#fff7f0"/></svg>`;

/** Loads the Maps JS API once per page (shared promise) with a hard timeout. */
function loadMaps(apiKey: string): Promise<MapsNs> {
  if (typeof window === "undefined") return Promise.reject(new Error("server"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (window.__hirfatiMaps) return window.__hirfatiMaps;

  window.__hirfatiMaps = new Promise<MapsNs>((resolve, reject) => {
    let settled = false;
    const done = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };
    const finish = () => {
      if (window.google?.maps) done(() => resolve(window.google!.maps));
      else done(() => reject(new Error("maps-unavailable")));
    };

    const existing = document.getElementById("hirfati-gmaps") as HTMLScriptElement | null;
    if (existing) {
      if (window.google?.maps) return finish();
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener("error", () => done(() => reject(new Error("maps-blocked"))), {
        once: true,
      });
    } else {
      const script = document.createElement("script");
      script.id = "hirfati-gmaps";
      script.async = true;
      script.defer = true;
      script.referrerPolicy = "strict-origin-when-cross-origin";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        apiKey,
      )}&v=weekly&language=ar&region=EG`;
      script.onload = finish;
      script.onerror = () => done(() => reject(new Error("maps-blocked")));
      document.head.appendChild(script);
    }

    window.setTimeout(() => done(() => reject(new Error("maps-timeout"))), LOAD_TIMEOUT_MS);
  });

  return window.__hirfatiMaps;
}

/**
 * Professional Google map of the craftsmen distribution.
 *
 * Privacy first: it only ever receives the pins the server already approved —
 * craftsmen who consented to the map, with coordinates rounded to ~1 km — and it
 * degrades to the bundled offline map when no API key is configured, when the key is
 * invalid, or when the script is blocked (CSP, offline, ad-blocker). The page never breaks.
 */
export function GoogleCraftsmenMap({
  apiKey,
  markers,
  center,
  zoom = 6,
  title = "خريطة توزيع الحرفيين",
  fallback,
  className = "",
}: {
  apiKey?: string;
  markers: GMapMarker[];
  center?: { lat: number; lng: number };
  zoom?: number;
  title?: string;
  fallback: ReactNode;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const key = (apiKey ?? "").trim();
  const cLat = center?.lat;
  const cLng = center?.lng;
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  // stable dependency: the array is rebuilt on every render of the server component
  const markersKey = useMemo(() => JSON.stringify(markers), [markers]);

  useEffect(() => {
    if (!key) return; // no key -> the fallback map renders instead
    let cancelled = false;
    loadMaps(key)
      .then((maps) => {
        if (cancelled || !hostRef.current) return;
        const list = JSON.parse(markersKey) as GMapMarker[];
        const bounds = new maps.LatLngBounds();
        const mapCenter =
          Number.isFinite(cLat) && Number.isFinite(cLng)
            ? { lat: cLat as number, lng: cLng as number }
            : list[0]
              ? { lat: list[0].lat, lng: list[0].lng }
              : { lat: 26.8, lng: 30.8 };
        const map = new maps.Map(hostRef.current, {
          center: mapCenter,
          zoom,
          mapTypeControl: false,
          streetViewControl: false,
          rotateControl: false,
          fullscreenControl: true,
          zoomControl: true,
          clickableIcons: false,
          gestureHandling: "greedy",
        });
        const info = new maps.InfoWindow();
        const icon = {
          url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PIN)}`,
          scaledSize: new maps.Size(30, 39),
          anchor: new maps.Point(15, 39),
        };

        for (const pin of list) {
          if (!Number.isFinite(pin.lat) || !Number.isFinite(pin.lng)) continue;
          const position = { lat: pin.lat, lng: pin.lng };
          const marker = new maps.Marker({ map, position, icon, title: pin.name });
          bounds.extend(position);

          const box = document.createElement("div");
          box.dir = "rtl";
          box.style.font = '600 13px/1.7 "IBM Plex Sans Arabic", sans-serif';
          const name = document.createElement("strong");
          name.textContent = pin.name;
          box.appendChild(name);
          if (pin.craft) {
            const craft = document.createElement("div");
            craft.style.fontWeight = "400";
            craft.textContent = pin.craft;
            box.appendChild(craft);
          }
          if (pin.label) {
            const label = document.createElement("div");
            label.style.fontWeight = "400";
            label.textContent = pin.label;
            box.appendChild(label);
          }
          if (pin.slug) {
            const link = document.createElement("a");
            link.href = `/craftsmen/${encodeURIComponent(pin.slug)}`;
            link.textContent = "افتح الملف";
            link.style.cssText = "display:inline-block;margin-top:6px;font-weight:700;color:#b84a32";
            box.appendChild(link);
          }

          marker.addListener("click", () => {
            info.setContent(box);
            info.open({ map, anchor: marker });
          });
        }

        if (list.length > 1 && !(Number.isFinite(cLat) && Number.isFinite(cLng))) map.fitBounds(bounds);
        if (!cancelled) setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });

    return () => {
      cancelled = true;
    };
  }, [key, markersKey, zoom, cLat, cLng]);

  if (!key || status === "failed") return <>{fallback}</>;

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-ink/10 bg-sand-2 ${className}`}>
      <div ref={hostRef} className="h-[380px] w-full sm:h-[460px]" aria-label={title} role="application" />
      {status === "loading" ? (
        <div className="absolute inset-0 grid place-items-center gap-2 bg-sand-2/85 text-sm text-ink-2">
          <span className="flex items-center gap-2">
            <Icon name="pin" className="size-4 animate-pulse text-clay" />
            بيحمّل خريطة الحرفيين…
          </span>
        </div>
      ) : null}
    </div>
  );
}
