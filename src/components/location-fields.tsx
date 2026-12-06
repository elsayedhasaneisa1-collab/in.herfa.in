"use client";

import { useMemo, useState } from "react";
import { CITIES, citiesOf } from "@/lib/design";
import { Icon } from "@/components/icons";

const PLACE_DETAILS_MAX = 300;

/**
 * Location fields shared by the "new craftsman" wizard and the dashboard profile:
 *  1. المحافظة  — every Egyptian governorate (27).
 *  2. المدينة   — the cities/districts of the selected governorate (cascading).
 *  3. وصف تفصيلي للمكان — optional free text (landmark, street, floor…).
 *
 * Field names stay `city` (governorate) and `area` (city) so the existing server
 * actions, indexes and public filters keep working unchanged.
 */
export function LocationFields({
  defaultGovernorate = "",
  defaultCity = "",
  defaultPlaceDetails = "",
  idPrefix = "loc",
  governorateRequired = true,
  onChange,
}: {
  defaultGovernorate?: string;
  defaultCity?: string;
  defaultPlaceDetails?: string;
  idPrefix?: string;
  governorateRequired?: boolean;
  /** mirrors the three values into the parent (live card preview, step validation) */
  onChange?: (values: { governorate: string; city: string; placeDetails: string }) => void;
}) {
  const [governorate, setGovernorate] = useState(defaultGovernorate);
  const [city, setCity] = useState(defaultCity);
  const [placeDetails, setPlaceDetails] = useState(defaultPlaceDetails);

  const emit = (values: { governorate?: string; city?: string; placeDetails?: string }) =>
    onChange?.({
      governorate: values.governorate ?? governorate,
      city: values.city ?? city,
      placeDetails: values.placeDetails ?? placeDetails,
    });

  const cityOptions = useMemo(() => {
    const list = citiesOf(governorate);
    // keep a legacy/free-text value selectable so old profiles never lose their city
    if (city && !list.includes(city)) return [city, ...list];
    return list;
  }, [governorate, city]);

  return (
    <>
      <div>
        <label className="label" htmlFor={`${idPrefix}-governorate`}>
          المحافظة
        </label>
        <select
          id={`${idPrefix}-governorate`}
          name="city"
          className="input"
          value={governorate}
          required={governorateRequired}
          onChange={(event) => {
            const next = event.target.value;
            setGovernorate(next);
            // a city of another governorate is never valid
            const keepCity = city && citiesOf(next).includes(city) ? city : "";
            setCity(keepCity);
            emit({ governorate: next, city: keepCity });
          }}
        >
          <option value="">اختار المحافظة</option>
          {CITIES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor={`${idPrefix}-city`}>
          المدينة
        </label>
        <select
          id={`${idPrefix}-city`}
          name="area"
          className="input"
          value={city}
          disabled={!governorate}
          onChange={(event) => {
            setCity(event.target.value);
            emit({ city: event.target.value });
          }}
        >
          <option value="">
            {governorate ? `اختار مدينة في ${governorate}` : "اختار المحافظة الأول"}
          </option>
          {cityOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[11px] text-ink-3">
          {governorate
            ? `${cityOptions.length} مدينة/حي في ${governorate}`
            : "اختار المحافظة تظهر لك كل مدنها."}
        </p>
      </div>

      <div className="sm:col-span-2">
        <label className="label" htmlFor={`${idPrefix}-place-details`}>
          وصف تفصيلي للمكان <span className="font-normal text-ink-3">(اختياري)</span>
        </label>
        <div className="relative">
          <textarea
            id={`${idPrefix}-place-details`}
            name="placeDetails"
            className="input min-h-24"
            rows={3}
            maxLength={PLACE_DETAILS_MAX}
            value={placeDetails}
            onChange={(event) => {
              setPlaceDetails(event.target.value);
              emit({ placeDetails: event.target.value });
            }}
            placeholder="مثال: شارع عباس العقاد، عمارة رقم 12، الدور الثالث، بجوار مسجد الرحمن، الشقة على يمين المصعد"
          />
          <span className="pointer-events-none absolute bottom-2 left-3 rounded-full bg-sand-2 px-2 py-0.5 text-[10px] text-ink-3">
            {placeDetails.length}/{PLACE_DETAILS_MAX}
          </span>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-3">
          <Icon name="pin" className="size-3.5 text-clay" />
          بيسهّل على العميل يوصلك — بيتعرض في صفحتك العامة، ومش إجباري.
        </p>
      </div>
    </>
  );
}
