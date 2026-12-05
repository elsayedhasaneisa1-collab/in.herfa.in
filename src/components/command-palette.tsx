"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, IconBadge } from "@/components/icons";
import { triggerSphereThemeToggle } from "@/components/theme-toggle";
import { CRAFTS, GOVERNORATES_SEED } from "@/lib/design";

type QuickAction = {
  id: string;
  label: string;
  sub: string;
  icon: string;
  tone: "clay" | "gold" | "teal" | "olive" | "ink";
  href?: string;
  onRun?: (origin: { x: number; y: number }) => void;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: "lab",
    label: "مختبر الابتكارات وكاشف المغالاة وعقود PNG ✨",
    sub: "فحص الأسعار • عقد الدفعات • تحديد الأعطال على الصورة • استوديو ريلز",
    icon: "rocket",
    tone: "clay",
    href: "/lab",
  },
  {
    id: "emergency",
    label: "طلب حرفي طوارئ 24 ساعة",
    sub: "سباكة • كهرباء • تكييف — استجابة فورية",
    icon: "zap",
    tone: "clay",
    href: "/emergency",
  },
  {
    id: "requests",
    label: "اطلب خدمة واستقبل عروض أسعار",
    sub: "ارفق صورة المشكلة وقارن عروض الحرفيين الموثقين",
    icon: "megaphone",
    tone: "gold",
    href: "/requests",
  },
  {
    id: "nearby",
    label: "حرفيون بالقرب من موقعي",
    sub: "خريطة تفاعلية بنطاق 5 إلى 50 كم",
    icon: "compass",
    tone: "teal",
    href: "/nearby",
  },
  {
    id: "estimate",
    label: "حاسبة التكلفة التقريبية",
    sub: "اعرف رينج السعر قبل ما تطلب الحرفي",
    icon: "scale",
    tone: "olive",
    href: "/estimate",
  },
  {
    id: "compare",
    label: "مقارنة الحرفيين جنباً إلى جنب",
    sub: "قارن التقييم والخبرة وبداية الأسعار",
    icon: "shield",
    tone: "clay",
    href: "/compare",
  },
  {
    id: "track",
    label: "تتبع حالة طلبك بكود التتبع",
    sub: "مثال: HRF-1042",
    icon: "search",
    tone: "teal",
    href: "/track",
  },
  {
    id: "theme",
    label: "تبديل الوضع الليلي / النهاري",
    sub: "تأثير الكرة الضوئية المتمددة",
    icon: "moon",
    tone: "gold",
    onRun: (origin) => triggerSphereThemeToggle(origin),
  },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hirfa-open-command", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("hirfa-open-command", onCustomOpen);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
      setListening(false);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  const filteredActions = useMemo(
    () =>
      !q
        ? QUICK_ACTIONS
        : QUICK_ACTIONS.filter(
            (a) => a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q),
          ),
    [q],
  );

  const filteredCrafts = useMemo(
    () => (!q ? CRAFTS : CRAFTS.filter((c) => c.label.toLowerCase().includes(q))),
    [q],
  );

  const filteredGovs = useMemo(
    () =>
      !q
        ? GOVERNORATES_SEED.slice(0, 6)
        : GOVERNORATES_SEED.filter(
            (g) =>
              g.governorate.toLowerCase().includes(q) ||
              g.areas.some((a) => a.toLowerCase().includes(q)),
          ).slice(0, 6),
    [q],
  );

  function startVoiceSearch() {
    if (typeof window === "undefined") return;
    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      inputRef.current?.focus();
      return;
    }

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
        const text = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        if (text) setQuery(text);
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function handleNavigate(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="البحث الذكي السريع"
        title="البحث السريع ولوحة الأوامر (Ctrl + K)"
        className="group inline-flex h-10 items-center gap-2 rounded-full border border-ink/15 bg-[#fffdf8] px-3 text-xs font-semibold text-ink-2 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-clay hover:text-clay"
      >
        <Icon name="search" className="size-4 text-clay transition-transform group-hover:scale-110" />
        <span className="hidden sm:inline">بحث ذكي</span>
        <kbd className="hidden rounded-md border border-ink/15 bg-sand-2 px-1.5 py-0.5 font-sans text-[10px] font-bold text-ink-3 md:inline-block">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] grid items-start justify-center bg-ink/70 p-4 pt-14 backdrop-blur-md sm:pt-20"
          onClick={() => setOpen(false)}
        >
          <div
            className="card relative w-full max-w-2xl overflow-hidden border-2 border-ink/20 shadow-pop animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Header */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) {
                  handleNavigate(`/craftsmen?q=${encodeURIComponent(query.trim())}`);
                }
              }}
              className="flex items-center gap-2 border-b border-ink/10 px-4 py-3.5"
            >
              <Icon name="search" className="size-5 shrink-0 text-clay" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن حرفة، عطل، محافظة، أو قل بصوتك «سباك في مدينة نصر»…"
                className="w-full bg-transparent text-sm font-medium text-ink placeholder:text-ink-3 focus:outline-none sm:text-base"
              />
              <button
                type="button"
                onClick={startVoiceSearch}
                title="ابحث بصوتك باللهجة المصرية"
                className={`grid size-9 shrink-0 place-items-center rounded-full border transition-all ${
                  listening
                    ? "animate-pulse border-clay bg-clay text-white shadow-soft"
                    : "border-ink/15 bg-sand-2 text-ink-2 hover:border-clay hover:text-clay"
                }`}
              >
                <Icon name="mic" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-ink/15 bg-sand-2 px-2 py-1 text-[11px] font-bold text-ink-3 hover:text-ink"
              >
                ESC
              </button>
            </form>

            {listening ? (
              <div className="flex items-center justify-center gap-2 bg-clay/12 px-4 py-2 text-xs font-bold text-clay">
                <span className="size-2 animate-ping rounded-full bg-clay" />
                جاري الاستماع… اتكلم دلوقتي (مثلاً: نجار مطابخ في المعادي)
              </div>
            ) : null}

            {/* Results Body */}
            <div className="max-h-[68vh] space-y-5 overflow-y-auto p-4 sm:p-5">
              {query.trim() ? (
                <button
                  type="button"
                  onClick={() => handleNavigate(`/craftsmen?q=${encodeURIComponent(query.trim())}`)}
                  className="flex w-full items-center justify-between rounded-2xl border border-clay/30 bg-clay/10 px-4 py-3 text-right transition-colors hover:bg-clay hover:text-white"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold">
                    <Icon name="search" className="size-4" />
                    ابحث في الدليل عن «{query.trim()}»
                  </span>
                  <span className="text-xs opacity-80">اضغط Enter ↵</span>
                </button>
              ) : null}

              {/* Crafts */}
              {filteredCrafts.length ? (
                <div>
                  <p className="mb-2.5 text-xs font-bold text-ink-3">التخصصات السريعة</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {filteredCrafts.map((craft) => (
                      <button
                        key={craft.key}
                        type="button"
                        onClick={() =>
                          handleNavigate(`/craftsmen?craft=${encodeURIComponent(craft.key)}`)
                        }
                        className="flex items-center gap-2 rounded-xl border border-ink/10 bg-sand-2/70 p-2 text-right text-xs font-semibold text-ink transition-all hover:-translate-y-0.5 hover:border-clay hover:text-clay"
                      >
                        <IconBadge
                          name={craft.icon}
                          size="sm"
                          tone="auto"
                          className="size-7 rounded-lg"
                        />
                        <span className="truncate">{craft.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Quick Actions */}
              {filteredActions.length ? (
                <div>
                  <p className="mb-2.5 text-xs font-bold text-ink-3">أدوات وأوامر سريعة</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {filteredActions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={(e) => {
                          if (act.onRun) {
                            act.onRun({ x: e.clientX || window.innerWidth / 2, y: e.clientY || 60 });
                            setOpen(false);
                          } else if (act.href) {
                            handleNavigate(act.href);
                          }
                        }}
                        className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-[#fffdf8] p-3 text-right transition-all hover:-translate-y-0.5 hover:border-clay"
                      >
                        <IconBadge name={act.icon} tone={act.tone} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-ink">{act.label}</p>
                          <p className="truncate text-[11px] text-ink-3">{act.sub}</p>
                        </div>
                        <Icon name="arrowLeft" className="size-4 shrink-0 text-ink-3" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Governorates */}
              {filteredGovs.length ? (
                <div>
                  <p className="mb-2 text-xs font-bold text-ink-3">تصفح بالمحافظة</p>
                  <div className="flex flex-wrap gap-1.5">
                    {filteredGovs.map((g) => (
                      <button
                        key={g.governorate}
                        type="button"
                        onClick={() =>
                          handleNavigate(`/craftsmen?city=${encodeURIComponent(g.governorate)}`)
                        }
                        className="chip hover:border-clay hover:text-clay"
                      >
                        <Icon name="pin" className="size-3.5 text-clay" />
                        {g.governorate}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
