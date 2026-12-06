"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronDown,
  MapPin,
  Search,
} from "lucide-react";
import { CRAFTS } from "@/lib/design";

const stories = [
  {
    image: "/images/workshop-cover.jpg",
    title: "فنّ النجارة",
    type: "CARPENTRY",
    alt: "نجار يعمل بالفأرة اليدوية داخل ورشته",
  },
  {
    image: "/images/gallery/work-1.jpg",
    title: "صنعة الترميم",
    type: "RESTORATION",
    alt: "حرفي يرمم قطعة خشبية على طاولة العمل",
  },
  {
    image: "/images/gallery/work-5.jpg",
    title: "صناعة الآلات",
    type: "INSTRUMENT MAKING",
    alt: "حرفي يصنع آلة موسيقية في ورشته",
  },
];

export function WorkshopHero({ cities }: { cities: string[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const story = stories[index];
  return (
    <section className="editorial-hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="hero-kicker">
          <span className="red-dot" /> منصّة مصرية لأهل الصنعة
        </div>
        <h1 id="hero-title">
          لكل شغلانة،
          <br />
          <em>حرفيّها الصح.</em>
        </h1>
        <p className="hero-intro">
          من إصلاح بسيط لتشطيب بيت كامل. اكتشف أصحاب الصنعة في منطقتك، وتواصل
          معاهم مباشرة.
        </p>
        <form
          action="/craftsmen"
          method="get"
          className="directory-search"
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
            const match = CRAFTS.find(
              (c) =>
                c.key === text || c.label === text || c.key === aliases[text],
            );
            if (match) search.set("craft", match.key);
            else if (text) search.set("q", text);
            if (city) search.set("city", city);
            router.push("/craftsmen" + (search.size ? "?" + search : ""));
          }}
        >
          <label className="search-words">
            <Search aria-hidden="true" size={19} />
            <input
              aria-label="ابحث عن حرفة أو خدمة"
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="بتدور على حرفة إيه؟"
              autoComplete="off"
              maxLength={100}
            />
          </label>
          <label className="search-city">
            <MapPin aria-hidden="true" size={17} />
            <select
              aria-label="المحافظة"
              name="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="">كل المحافظات</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" size={13} />
          </label>
          <button type="submit">
            ابحث <ArrowLeft size={16} aria-hidden="true" />
          </button>
        </form>
        <div className="popular-search">
          <span>بحث سريع:</span>
          {[
            ["نجّار", "نجارة"],
            ["سبّاك", "سباكة"],
            ["كهربائي", "كهرباء"],
          ].map(([label, key]) => (
            <Link
              key={key}
              href={"/craftsmen?craft=" + encodeURIComponent(key)}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
      <div className="hero-picture-wrap">
        <div className="hero-picture-face">
          <Image fill sizes="(max-width: 760px) 96vw, 48vw"
            key={story.image}
            className="cover-image"
            src={story.image}
            alt={story.alt}
            fetchPriority={index === 0 ? "high" : "auto"}
          />
          <div className="cover-shade" />
        </div>
        <div className="photo-chip">
          <span className="live-square" /> من داخل الورشة{" "}
          <Camera size={13} strokeWidth={1.6} />
        </div>
        <div className="story-footer">
          <div className="story-caption" aria-live="polite">
            <span className="story-index" dir="ltr">
              0{index + 1} <i /> {story.type}
            </span>
            <b>{story.title}</b>
          </div>
          <div className="story-controls">
            <button
              type="button"
              aria-label="الصورة السابقة"
              onClick={() =>
                setIndex((index + stories.length - 1) % stories.length)
              }
            >
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              aria-label="الصورة التالية"
              onClick={() => setIndex((index + 1) % stories.length)}
            >
              <ArrowLeft size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
