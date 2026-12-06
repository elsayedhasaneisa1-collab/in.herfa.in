"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import { CRAFTS } from "@/lib/design";

export function WorkshopHero({ cities }: { cities: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [craft, setCraft] = useState("");

  return (
    <section className="classic-hero" aria-labelledby="hero-title">
      <div className="classic-hero-bg" aria-hidden="true">
        <svg viewBox="0 0 900 520" className="classic-hero-arch" preserveAspectRatio="xMidYMid meet">
          <path d="M220 500 V250 A230 230 0 0 1 680 250 V500" />
          <path d="M290 500 V265 A160 160 0 0 1 610 265 V500" />
          <line x1="450" y1="105" x2="450" y2="500" />
          <line x1="220" y1="500" x2="680" y2="500" />
          <path d="M120 500 Q170 380 220 360" />
          <path d="M780 500 Q730 380 680 360" />
        </svg>
      </div>
      <div className="classic-hero-content">
        <div className="classic-kicker">
          <span aria-hidden="true" />
          البحث الذكي والأقرب لك
        </div>
        <h1 id="hero-title">دليل الحرفيين</h1>
        <p className="classic-hero-sub">
          فلتر بالتخصص والمحافظة والمنطقة، اعرض أقرب الحرفيين لموقعك، وقارن
          بينهم حسب السعر والتقييم والخبرة قبل التواصل.
        </p>
        <Link href="/requests" className="classic-cta">
          <span className="classic-cta-plus">+</span>
          اطلب عروض أسعار من السوق
        </Link>

        <form
          className="classic-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const search = new URLSearchParams();
            const text = q.trim();
            const aliases: Record<string, string> = {
              نجار: "نجارة",
              سباك: "سباكة",
              كهربائي: "كهرباء",
              نقاش: "دهان وديكور",
              حداد: "حدادة ولحام",
            };
            const direct = CRAFTS.find(
              (c) => c.key === craft || c.label === craft,
            );
            if (direct) search.set("craft", direct.key);
            const match = CRAFTS.find(
              (c) =>
                c.key === text || c.label === text || c.key === aliases[text],
            );
            if (!direct && match) search.set("craft", match.key);
            else if (text) search.set("q", text);
            router.push("/craftsmen" + (search.size ? "?" + search : ""));
          }}
        >
          <div className="classic-search-field">
            <Search aria-hidden="true" size={20} />
            <input
              aria-label="بحث ذكي عن حرفي أو خدمة"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="بحث ذكي: نجار، تسريب مياه، فريون تكييف، مدخل..."
              autoComplete="off"
            />
          </div>
          <div className="classic-select-field">
            <select
              aria-label="التخصص"
              value={craft}
              onChange={(e) => setCraft(e.target.value)}
            >
              <option value="">كل التخصصات</option>
              {CRAFTS.map((c) => (
                <option key={c.id} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" size={18} />
          </div>
        </form>
      </div>
    </section>
  );
}
