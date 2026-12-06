"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, LayoutGrid, Minus } from "lucide-react";
import { CRAFTS } from "@/lib/design";
import { Icon } from "@/components/icons";

export function CraftCatalogue() {
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? CRAFTS : CRAFTS.slice(0, 6);
  return (
    <section
      id="crafts"
      className="craft-section"
      aria-labelledby="crafts-title"
    >
      <div className="section-top">
        <div>
          <div className="section-kicker">
            <i />
            دليل التخصصات{" "}
            <span className="index-en" dir="ltr">
              / CRAFT INDEX
            </span>
          </div>
          <h2 id="crafts-title">تصفّح حسب الحرفة</h2>
        </div>
        {CRAFTS.length > 6 && (
          <button
            type="button"
            className="all-crafts"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            aria-controls="craft-list"
          >
            {expanded ? "عرض أقل" : "كل الحِرف"}
            {expanded ? <Minus size={15} /> : <ArrowLeft size={16} />}
          </button>
        )}
      </div>
      <div id="craft-list" className="craft-grid">
        {rows.map((craft, i) => (
          <Link
            href={"/craftsmen?craft=" + encodeURIComponent(craft.key)}
            key={craft.slug}
            className="craft-tile"
          >
            <div className="trade-visual">
              <span className="trade-number" dir="ltr">
                {String(i + 1).padStart(2, "0")}
              </span>
              {craft.illustration ? (
                <Image
                  src={craft.illustration}
                  unoptimized
                  alt=""
                  width={170}
                  height={122}
                  className="trade-object"
                />
              ) : (
                <span className="craft-glyph">
                  <Icon name={craft.icon} className="size-8" />
                </span>
              )}
            </div>
            <h3>{craft.label}</h3>
            <p>{craft.description}</p>
            <ArrowUpLeft className="craft-link-arrow" size={14} />
          </Link>
        ))}
      </div>
      {rows.length === 0 && (
        <p className="flex items-center gap-2 py-5">
          <LayoutGrid size={18} /> سيتم نشر التخصصات هنا عند إضافتها.
        </p>
      )}
    </section>
  );
}
