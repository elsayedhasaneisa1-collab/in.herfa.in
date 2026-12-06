"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, IconBadge } from "@/components/icons";

type SpecialtyItem = { id: number; name: string; icon: string };
type LocationItem = { id: number; governorate: string };

const COMMON_PROBLEMS = [
  {
    label: "تسريب مياه / سباكة",
    craft: "سباكة",
    icon: "drop",
    est: "يبدأ من 250 ج.م",
    q: "تسريب مياه",
  },
  {
    label: "صيانة وشحن تكييف",
    craft: "تكييف وصيانة",
    icon: "snowflake",
    est: "يبدأ من 350 ج.م",
    q: "صيانة تكييف",
  },
  {
    label: "قفلة أو تأسيس كهرباء",
    craft: "كهرباء",
    icon: "plug",
    est: "يبدأ من 250 ج.م",
    q: "كهرباء",
  },
  {
    label: "صيانة أو تفصيل مطبخ",
    craft: "نجارة",
    icon: "hammer",
    est: "يبدأ من 600 ج.م",
    q: "مطبخ",
  },
  {
    label: "دهان وتشطيب شقة",
    craft: "دهان وديكور",
    icon: "roller",
    est: "يبدأ من 900 ج.م",
    q: "دهان",
  },
];

export function SmartHeroSearch({
  specialties,
  locations,
}: {
  specialties: SpecialtyItem[];
  locations: LocationItem[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [craft, setCraft] = useState("");
  const [city, setCity] = useState("");
  const [listening, setListening] = useState(false);

  function handleVoice() {
    if (typeof window === "undefined") return;
    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) return;

    try {
      const rec = new SpeechRecognitionCtor() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      rec.lang = "ar-EG";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        if (spoken) {
          setQ(spoken);
          // Auto-match specialty & governorate if mentioned in speech
          const foundCraft = specialties.find(
            (s) =>
              spoken.includes(s.name) ||
              (s.name === "سباكة" && spoken.includes("سباك")) ||
              (s.name === "نجارة" && spoken.includes("نجار")) ||
              (s.name === "كهرباء" && spoken.includes("كهربائ")) ||
              (s.name.includes("تكييف") && spoken.includes("تكييف")) ||
              (s.name.includes("دهان") && (spoken.includes("نقاش") || spoken.includes("دهان"))),
          );
          if (foundCraft) setCraft(foundCraft.name);

          const foundCity = locations.find((l) => spoken.includes(l.governorate));
          if (foundCity) setCity(foundCity.governorate);
        }
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  return (
    <div className="mt-8">
      <form
        action="/craftsmen"
        method="get"
        onSubmit={(e) => {
          e.preventDefault();
          const params = new URLSearchParams();
          if (q.trim()) params.set("q", q.trim());
          if (craft) params.set("craft", craft);
          if (city) params.set("city", city);
          router.push(`/craftsmen${params.toString() ? `?${params.toString()}` : ""}`);
        }}
        className="card relative grid gap-2 border-2 border-ink/15 p-2.5 shadow-pop sm:grid-cols-[1.3fr_1fr_1fr_auto]"
      >
        <div className="relative flex items-center">
          <Icon
            name="search"
            className="pointer-events-none absolute right-3.5 top-1/2 size-4.5 -translate-y-1/2 text-clay"
          />
          <input
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="input border-0 bg-transparent pr-10 pl-10 shadow-none focus:shadow-none"
            placeholder="ابحث عن حرفة أو عطل أو قل بصوتك…"
          />
          <button
            type="button"
            onClick={handleVoice}
            title="ابحث بصوتك باللهجة المصرية"
            aria-label="البحث الصوتي"
            className={`absolute left-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full transition-all ${
              listening
                ? "animate-pulse bg-clay text-white shadow-soft"
                : "bg-ink/6 text-ink-3 hover:bg-clay/15 hover:text-clay"
            }`}
          >
            <Icon name="mic" className="size-4" />
          </button>
        </div>

        <select
          name="craft"
          value={craft}
          onChange={(e) => setCraft(e.target.value)}
          className="input"
        >
          <option value="">كل التخصصات</option>
          {specialties.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          name="city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="input"
        >
          <option value="">كل المحافظات</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.governorate}>
              {loc.governorate}
            </option>
          ))}
        </select>

        <button type="submit" className="btn btn-clay shrink-0">
          <Icon name="search" className="size-4" />
          ابحث الآن
        </button>
      </form>

      {listening ? (
        <p className="mt-2 flex items-center gap-2 text-xs font-bold text-clay">
          <span className="size-2 animate-ping rounded-full bg-clay" />
          اتكلم دلوقتي… مثلاً: «عايز سباك شاطر في القاهرة»
        </p>
      ) : null}

      {/* Smart Instant Problem Diagnosis Chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-xs font-bold text-ink-3">
          <Icon name="sparkles" className="size-3.5 text-clay" />
          تشخيص سريع بالسعر:
        </span>
        {COMMON_PROBLEMS.map((prob) => (
          <Link
            key={prob.label}
            href={`/craftsmen?craft=${encodeURIComponent(prob.craft)}&q=${encodeURIComponent(prob.q)}`}
            className="chip group gap-1.5 py-1 pr-1.5 pl-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-clay"
          >
            <IconBadge name={prob.icon} size="sm" tone="auto" className="size-6 rounded-full" />
            <span className="font-semibold text-ink group-hover:text-clay">{prob.label}</span>
            <span className="rounded-full bg-clay/12 px-2 py-0.5 text-[10px] font-bold text-clay">
              {prob.est}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
