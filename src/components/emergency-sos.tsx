"use client";

import Link from "next/link";
import { useState } from "react";
import { CraftsmanCard } from "@/components/craftsman-card";
import { Icon, IconBadge } from "@/components/icons";
import type { CraftsmanWithPlan } from "@/lib/data";
import { phoneLink, whatsappLink } from "@/lib/utils";

const SOS_CASES = [
  {
    key: "سباكة",
    title: "تسريب مياه / كسر ماسورة",
    icon: "drop",
    safetyTip: "اقفل محبس المياه الرئيسي للشقة فوراً وامسح المياه القريبة من أي فيشة كهرباء.",
    urgentMsg: "عندي طوارئ تسريب مياه محتاج سباك فوراً",
  },
  {
    key: "كهرباء",
    title: "قفلة كهرباء / شرار باللوحة",
    icon: "plug",
    safetyTip: "افصل القاطع الرئيسي (الأوتوماتيك) من لوحة الكهرباء ولا تلمس أي سلك مكشوف.",
    urgentMsg: "عندي عطل طوارئ كهرباء محتاج فني كهربائي فوراً",
  },
  {
    key: "تكييف وصيانة",
    title: "تكييف توقف أو يسرب مياه",
    icon: "snowflake",
    safetyTip: "افصل مفتاح التكييف الكهربائي لتجنب تلف الكباس لحين وصول الفني.",
    urgentMsg: "عندي عطل طوارئ في التكييف محتاج فني صيانة",
  },
  {
    key: "نجارة",
    title: "كسر قفل باب / ضلفة معلقة",
    icon: "hammer",
    safetyTip: "تجنب دفع الباب بالقوة حتى لا ينكسر حلق الخشب، الفني يفتح الكالون بأمان.",
    urgentMsg: "عندي مشكلة طارئة في قفل الباب محتاج نجار فوراً",
  },
];

export function EmergencySosDispatcher({ list }: { list: CraftsmanWithPlan[] }) {
  const [selectedCraft, setSelectedCraft] = useState<string>("");

  const activeCase = SOS_CASES.find((c) => c.key === selectedCraft);
  const filtered = selectedCraft
    ? list.filter((c) => c.craft === selectedCraft)
    : list;
  const displayList = filtered.length ? filtered : list;
  const fastest = displayList[0];

  return (
    <div className="mt-8 space-y-8">
      {/* Interactive SOS Selector */}
      <div className="card border-2 border-clay/30 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-bold text-ink">
            <span className="relative flex size-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clay opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-clay" />
            </span>
            اختار نوع العطل الطارئ للفلترة الفورية وإرشادات الأمان:
          </p>
          {selectedCraft ? (
            <button
              type="button"
              onClick={() => setSelectedCraft("")}
              className="text-xs font-semibold text-clay hover:underline"
            >
              عرض كل تخصصات الطوارئ ({list.length})
            </button>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SOS_CASES.map((item) => {
            const active = selectedCraft === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedCraft(active ? "" : item.key)}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-right transition-all hover:-translate-y-0.5 ${
                  active
                    ? "border-clay bg-clay text-white shadow-soft"
                    : "border-ink/12 bg-sand-2/70 text-ink hover:border-clay"
                }`}
              >
                {active ? (
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/20 text-white">
                    <Icon name={item.icon} className="size-5" />
                  </span>
                ) : (
                  <IconBadge name={item.icon} size="md" tone="auto" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{item.title}</p>
                  <p className={`text-[11px] ${active ? "text-white/80" : "text-ink-3"}`}>
                    {item.key} • استجابة فورية
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Instant Safety Banner + Fastest Responder */}
        {activeCase ? (
          <div className="mt-5 grid gap-4 rounded-2xl border border-gold/40 bg-gold/12 p-4 sm:grid-cols-[1.3fr_1fr] sm:items-center">
            <div className="flex items-start gap-3">
              <IconBadge name="shield" tone="gold" size="md" />
              <div>
                <p className="text-xs font-bold text-ink">نصيحة أمان فورية لحين وصول الحرفي:</p>
                <p className="mt-0.5 text-xs leading-6 text-ink-2">{activeCase.safetyTip}</p>
              </div>
            </div>
            {fastest ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <a
                  href={phoneLink(fastest.phone)}
                  className="btn btn-clay px-4 py-2 text-xs"
                >
                  <Icon name="phone" className="size-3.5" />
                  اتصل بأسرع حرفي ({fastest.name.split(" ")[0]})
                </a>
                <a
                  href={whatsappLink(
                    fastest.whatsapp || fastest.phone,
                    `${activeCase.urgentMsg} — شفت ملفك في قسم الطوارئ على حِرفتي`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline px-4 py-2 text-xs"
                >
                  <Icon name="whatsapp" className="size-3.5" />
                  واتساب طوارئ
                </a>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Filtered Emergency Craftsmen Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {displayList.map((c) => (
          <div key={c.id} className="relative">
            <span className="absolute -top-2.5 right-4 z-10 inline-flex items-center gap-1 rounded-full bg-clay px-3 py-1 text-[11px] font-bold text-white shadow-soft">
              <Icon name="zap" className="size-3.5" />
              استجابة ~{c.responseMinutes} دقيقة
            </span>
            <CraftsmanCard craftsman={c} />
          </div>
        ))}
        {!displayList.length ? (
          <p className="card p-10 text-center text-ink-3 sm:col-span-2 lg:col-span-3">
            مفيش حرفيين طوارئ متاحين حالياً —{" "}
            <Link href="/requests?urgent=1" className="font-bold text-clay underline">
              انشر طلب عاجل
            </Link>{" "}
            وهيوصل إشعار فوري للمتاحين.
          </p>
        ) : null}
      </div>
    </div>
  );
}
