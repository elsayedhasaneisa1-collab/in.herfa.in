"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, IconBadge } from "@/components/icons";

const GROUP_SERVICES = [
  { label: "غسيل وصيانة التكييفات", craft: "تكييف وصيانة", unitPrice: 400 },
  { label: "صيانة وفحص السباكة والفلاتر", craft: "سباكة", unitPrice: 300 },
  { label: "مراجعة لوحات الكهرباء والإنتركم", craft: "كهرباء", unitPrice: 350 },
  { label: "تنظيف خزانات ومداخل العمارة", craft: "تنظيف وصيانة", unitPrice: 650 },
];

export function CompoundGroupDealBuilder() {
  const [neighbors, setNeighbors] = useState(4);
  const [buildingName, setBuildingName] = useState("برج النيل / كمبوند الزهور");
  const [serviceIdx, setServiceIdx] = useState(0);

  const selected = GROUP_SERVICES[serviceIdx] ?? GROUP_SERVICES[0];
  const discountPct = neighbors >= 8 ? 30 : neighbors >= 5 ? 22 : neighbors >= 3 ? 15 : 10;
  const discountedUnit = Math.round(selected.unitPrice * (1 - discountPct / 100));
  const totalSaving = (selected.unitPrice - discountedUnit) * neighbors;

  const waInviteText = `👋 يا جيراني في (${buildingName})، بنجمّع طلب جماعي لخدمة «${selected.label}» عبر منصة حِرفتي عشان ناخد خصم جماعي ${discountPct}% (السعر للشقة ${discountedUnit} ج.م بدل ${selected.unitPrice} ج.م). اللي حابب ينضم يبعتلي رقم شقته!`;

  return (
    <div className="card mt-10 border-2 border-teal/30 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="eyebrow text-teal">ميزة تجمع الجيران والكمبوند</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">جمّع جيرانك في نفس العمارة… ووفّروا لحد 30%</h2>
          <p className="mt-1 text-sm text-ink-2">
            لما الحرفي يزور نفس العمارة أو الكمبوند لأكتر من شقة في نفس اليوم، بيوفّر وقت ومواصلات
            وبيدي خصم جماعي لكل الشقق.
          </p>
        </div>
        <IconBadge name="users" tone="teal" size="lg" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="gd-service">
            الخدمة الجماعية المطلوبة
          </label>
          <select
            id="gd-service"
            className="input"
            value={serviceIdx}
            onChange={(e) => setServiceIdx(Number(e.target.value))}
          >
            {GROUP_SERVICES.map((s, idx) => (
              <option key={s.label} value={idx}>
                {s.label} ({s.craft})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="gd-building">
            اسم العمارة / الكمبوند / الشارع
          </label>
          <input
            id="gd-building"
            value={buildingName}
            onChange={(e) => setBuildingName(e.target.value)}
            className="input"
            placeholder="مثلاً: عمارة 14 شارع الطيران"
          />
        </div>

        <div>
          <label className="label" htmlFor="gd-count">
            عدد الشقق المشاركة: <span className="font-bold text-teal">{neighbors} شقق</span>
          </label>
          <input
            id="gd-count"
            type="range"
            min={2}
            max={12}
            value={neighbors}
            onChange={(e) => setNeighbors(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-teal"
          />
          <div className="mt-1 flex justify-between text-[11px] text-ink-3">
            <span>شقتين (10%)</span>
            <span>5 شقق (22%)</span>
            <span>8+ شقق (30%)</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-sand">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs text-sand/65">نسبة الخصم الجماعي</p>
            <p className="stat-num mt-1 text-3xl text-gold">{discountPct}% خصم</p>
          </div>
          <div>
            <p className="text-xs text-sand/65">السعر للشقة الواحدة</p>
            <p className="stat-num mt-1 text-2xl text-sand">
              {discountedUnit} ج.م{" "}
              <s className="text-sm font-normal text-sand/45">{selected.unitPrice} ج.م</s>
            </p>
          </div>
          <div>
            <p className="text-xs text-sand/65">إجمالي توفير العمارة</p>
            <p className="stat-num mt-1 text-2xl text-clay-2">
              {totalSaving.toLocaleString("ar-EG-u-nu-latn")} ج.م
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(waInviteText)}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-white px-4 py-2.5 text-xs"
          >
            <Icon name="whatsapp" className="size-4 text-olive" />
            شارك الدعوة في جروب العمارة
          </a>
          <Link
            href={`/requests?craft=${encodeURIComponent(selected.craft)}&q=${encodeURIComponent(`${selected.label} - طلب جماعي ${neighbors} شقق (${buildingName})`)}&budgetMin=${discountedUnit * neighbors}&budgetMax=${selected.unitPrice * neighbors}`}
            className="btn btn-clay px-4 py-2.5 text-xs"
          >
            <Icon name="megaphone" className="size-4" />
            سجّل الطلب الجماعي ({neighbors} شقق)
          </Link>
        </div>
      </div>
    </div>
  );
}
