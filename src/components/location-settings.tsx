"use client";

import { useState } from "react";
import { updateLocationAction } from "@/app/actions/features";
import { EgyptMap } from "@/components/egypt-map";
import { Icon } from "@/components/icons";

export function LocationSettings({
  initial,
  governorates,
}: {
  initial: {
    lat: number;
    lng: number;
    consent: boolean;
    showOnMap: boolean;
    radius: number;
    cities: string[];
    areas: string[];
  };
  governorates: Array<{ governorate: string; lat: number; lng: number }>;
}) {
  const [pin, setPin] = useState({ lat: initial.lat, lng: initial.lng });
  const [consent, setConsent] = useState(initial.consent);
  const [showOnMap, setShowOnMap] = useState(initial.showOnMap);
  const [radius, setRadius] = useState(initial.radius);
  const [cities, setCities] = useState<string[]>(initial.cities);
  const [areas, setAreas] = useState(initial.areas.join("، "));
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin({ lat: Number(pos.coords.latitude.toFixed(4)), lng: Number(pos.coords.longitude.toFixed(4)) });
        setConsent(true);
        setBusy(false);
      },
      () => setBusy(false),
      { timeout: 8000 },
    );
  }

  return (
    <form
      action={async (fd) => {
        await updateLocationAction(fd);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }}
      className="card space-y-5 p-6"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-clay/12 text-clay">
          <Icon name="compass" className="size-6" />
        </span>
        <div>
          <h2 className="text-xl">الموقع ومناطق الخدمة</h2>
          <p className="text-xs text-ink-3">
            للعامة تظهر منطقتك التقريبية فقط — لا ننشر عنوانك الدقيق أو إحداثيات موقعك أبداً.
          </p>
        </div>
      </div>

      <label className="flex items-start gap-2 rounded-2xl border border-ink/15 bg-sand-2 p-4 text-sm">
        <input
          type="checkbox"
          name="locationConsent"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 size-4 accent-clay"
        />
        <span>
          <span className="block font-semibold">أوافق على استخدام موقع عملي التقريبي في «حرفيين بالقرب منك»</span>
          <span className="text-xs text-ink-3">بدون موافقتك لن يظهر موقعك على الخريطة أو في نتائج القرب.</span>
        </span>
      </label>

      <input type="hidden" name="lat" value={pin.lat} />
      <input type="hidden" name="lng" value={pin.lng} />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="label">حدد موقع عملك على الخريطة (اضغط على الخريطة أو على محافظة)</p>
          <EgyptMap
            mode="picker"
            dots={governorates.map((g) => ({ city: g.governorate, lat: g.lat, lng: g.lng }))}
            value={pin}
            onSelect={(lat, lng, city) => {
              setPin({ lat, lng });
              if (city) setCities((c) => (c.includes(city) ? c : [...c, city]));
            }}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={useMyLocation} disabled={busy} className="btn btn-outline px-3 py-2 text-xs">
              <Icon name="pin" className="size-4" />
              {busy ? "جاري التحديد..." : "استخدم موقعي الحالي"}
            </button>
            <span className="chip text-micro" dir="ltr">
              {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="ls-radius">
              نطاق الخدمة حول موقعك: {radius} كم
            </label>
            <input
              id="ls-radius"
              name="serviceRadiusKm"
              type="range"
              min={5}
              max={100}
              step={5}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full accent-clay"
            />
          </div>

          <div>
            <p className="label">المحافظات اللي بتقدم فيها خدماتك</p>
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-xl border border-ink/10 bg-[#fffdf8] p-3">
              {governorates.map((g) => (
                <label key={g.governorate} className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    name="serviceCities"
                    value={g.governorate}
                    checked={cities.includes(g.governorate)}
                    onChange={(e) =>
                      setCities((c) => (e.target.checked ? [...c, g.governorate] : c.filter((x) => x !== g.governorate)))
                    }
                    className="size-3.5 accent-clay"
                  />
                  {g.governorate}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="ls-areas">
              مناطق إضافية (مفصولة بفاصلة)
            </label>
            <input
              id="ls-areas"
              name="serviceAreas"
              value={areas}
              onChange={(e) => setAreas(e.target.value)}
              className="input"
              placeholder="مدينة نصر، المعادي، التجمع"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="showOnMap"
              checked={showOnMap}
              onChange={(e) => setShowOnMap(e.target.checked)}
              className="size-4 accent-clay"
            />
            أظهرني على الخريطة (بموقع تقريبي فقط)
          </label>
        </div>
      </div>

      <button type="submit" className="btn btn-primary">
        <Icon name="check" className="size-4" strokeWidth={2.4} />
        {saved ? "تم الحفظ" : "حفظ الموقع ومناطق الخدمة"}
        {saved ? <Icon name="check" className="size-4" /> : null}
      </button>
    </form>
  );
}
