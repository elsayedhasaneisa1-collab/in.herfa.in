"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { buildSlugQrMatrix } from "@/components/business-card";
import { Icon, IconBadge } from "@/components/icons";
import type { EstimateStat } from "@/components/cost-calculator";
import { craftIcon } from "@/lib/design";

const LAB_TABS = [
  { key: "auditor", label: "كاشف المغالاة والأسعار", icon: "scale" },
  { key: "contract", label: "عقد الاتفاق والدفعات PNG", icon: "shield" },
  { key: "annotator", label: "تحديد العطل على الصورة", icon: "camera" },
  { key: "studio", label: "استوديو إعلانات وريلز الحرفي", icon: "megaphone" },
  { key: "health", label: "فحص أمان شقتك (60 ثانية)", icon: "home" },
  { key: "gift", label: "كارت هدية وترشيح PNG", icon: "heart" },
] as const;

type LabTabKey = (typeof LAB_TABS)[number]["key"];

export function ViralInnovationLab({ stats }: { stats: EstimateStat[] }) {
  const [activeTab, setActiveTab] = useState<LabTabKey>("auditor");

  return (
    <div className="space-y-8">
      {/* Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {LAB_TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold transition-all sm:text-sm ${
                active
                  ? "border-clay bg-clay text-white shadow-pop -translate-y-0.5"
                  : "border-ink/12 bg-[#fffdf8] text-ink-2 hover:border-clay hover:text-clay"
              }`}
            >
              <Icon name={t.icon} className="size-4.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "auditor" ? <FairPriceQuoteAuditor stats={stats} /> : null}
      {activeTab === "contract" ? <SmartMilestoneContractGenerator /> : null}
      {activeTab === "annotator" ? <PhotoDefectAnnotator /> : null}
      {activeTab === "studio" ? <CraftsmanViralAdStudio /> : null}
      {activeTab === "health" ? <ApartmentHealthCheck /> : null}
      {activeTab === "gift" ? <ReferralGiftCardGenerator /> : null}
    </div>
  );
}

/* ========================================================================== */
/* 1. FAIR-PRICE QUOTE AUDITOR ("كاشف المغالاة والأسعار")                       */
/* ========================================================================== */

function FairPriceQuoteAuditor({ stats }: { stats: EstimateStat[] }) {
  const [craft, setCraft] = useState(stats[0]?.craft ?? "سباكة");
  const [quotedPrice, setQuotedPrice] = useState(1800);
  const [units, setUnits] = useState(1);
  const [includesMaterials, setIncludesMaterials] = useState(false);

  const stat = stats.find((s) => s.craft === craft) ?? stats[0] ?? {
    craft: "سباكة",
    min: 300,
    avg: 800,
    max: 1500,
    total: 6,
  };

  const audit = useMemo(() => {
    const baseAvg = (stat.avg || 750) * units * (includesMaterials ? 1.35 : 1);
    const fairMin = Math.round((baseAvg * 0.72) / 10) * 10;
    const fairMax = Math.round((baseAvg * 1.22) / 10) * 10;
    const diff = quotedPrice - fairMax;
    const ratio = quotedPrice / Math.max(1, baseAvg);

    let status: "bargain" | "fair" | "slightly_high" | "overpriced" = "fair";
    let label = "سعر عادل ومنطقي في السوق ✓";
    let color = "text-olive";
    let badgeBg = "bg-olive/15 text-olive border-olive/40";
    let advice =
      "السعر المعروض عليك متوافق مع متوسط أسعار الحرفيين الموثقين في مصر. تأكد فقط من الاتفاق على مدة الضمان.";

    if (quotedPrice < fairMin) {
      status = "bargain";
      label = "سعر لقطة (أقل من متوسط السوق) ✨";
      color = "text-teal";
      badgeBg = "bg-teal/15 text-teal border-teal/40";
      advice =
        "السعر ممتاز جداً! فقط تأكد من جودة الخامات المتفق عليها وخبرة الحرفي قبل البدء.";
    } else if (ratio > 1.55) {
      status = "overpriced";
      label = "تنبيه: مغالاة واضحة في السعر! 🚨";
      color = "text-clay";
      badgeBg = "bg-clay/15 text-clay border-clay/40";
      advice = `السعر المطلوب أعلى من السعر العادل بحوالي ${Math.max(100, diff).toLocaleString("ar-EG")} ج.م. ننصحك بطلب 3 عروض أسعار تنافسية على حِرفتي قبل الموافقة.`;
    } else if (quotedPrice > fairMax) {
      status = "slightly_high";
      label = "أعلى من المتوسط قليلاً (قابل للتفاوض) ⚖️";
      color = "text-gold";
      badgeBg = "bg-gold/15 text-[#9a6715] border-gold/40";
      advice = `يمكنك التفاوض لتخفيض حوالي ${Math.max(50, diff).toLocaleString("ar-EG")} ج.م للوصول لمتوسط السوق العادل.`;
    }

    const gaugePct = Math.min(96, Math.max(6, Math.round((quotedPrice / (fairMax * 1.7)) * 100)));
    return { fairMin, fairMax, baseAvg: Math.round(baseAvg), diff, status, label, color, badgeBg, advice, gaugePct };
  }, [stat, quotedPrice, units, includesMaterials]);

  const shareText = `🔍 فحصت عرض سعر (${craft}) على «كاشف المغالاة» في منصة حِرفتي:
• السعر المعروض عليّ: ${quotedPrice.toLocaleString("ar-EG")} ج.م
• السعر العادل في السوق: ${audit.fairMin.toLocaleString("ar-EG")} – ${audit.fairMax.toLocaleString("ar-EG")} ج.م
• النتيجة: ${audit.label}`;

  return (
    <div className="card border-2 border-ink/15 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">أول أداة من نوعها في مصر</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">كاشف المغالاة وفاحص عروض الأسعار الذكي</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            حد قالك سعر مصنعية أو صيانة ومش متأكد إذا كان غالي ولا مناسب؟ ادخل السعر هنا وقارنه
            فوراً بمتوسطات السوق الحقيقية.
          </p>
        </div>
        <IconBadge name="scale" tone="clay" size="lg" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div>
          <label className="label" htmlFor="aud-craft">
            التخصص
          </label>
          <select
            id="aud-craft"
            value={craft}
            onChange={(e) => setCraft(e.target.value)}
            className="input"
          >
            {stats.map((s) => (
              <option key={s.craft} value={s.craft}>
                {s.craft}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="aud-price">
            السعر المعروض عليك (ج.م)
          </label>
          <input
            id="aud-price"
            type="number"
            min={50}
            step={50}
            value={quotedPrice}
            onChange={(e) => setQuotedPrice(Math.max(50, Number(e.target.value) || 0))}
            className="input font-bold text-clay"
          />
        </div>

        <div>
          <label className="label" htmlFor="aud-units">
            عدد الوحدات / الغرف ({units})
          </label>
          <input
            id="aud-units"
            type="number"
            min={1}
            max={30}
            value={units}
            onChange={(e) => setUnits(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
            className="input"
          />
        </div>

        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-ink/12 bg-sand-2 px-3.5 py-3 text-xs font-bold">
            <input
              type="checkbox"
              checked={includesMaterials}
              onChange={(e) => setIncludesMaterials(e.target.checked)}
              className="size-4 accent-clay"
            />
            العرض شامل الخامات
          </label>
        </div>
      </div>

      {/* Verdict Meter */}
      <div className="mt-7 rounded-3xl border border-ink/12 bg-sand-2/80 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`chip border px-3.5 py-1.5 text-xs font-bold ${audit.badgeBg}`}>
            {audit.label}
          </span>
          <span className="text-xs font-semibold text-ink-3">
            النطاق العادل في السوق:{" "}
            <strong className="text-ink">
              {audit.fairMin.toLocaleString("ar-EG")} – {audit.fairMax.toLocaleString("ar-EG")} ج.م
            </strong>
          </span>
        </div>

        {/* Visual Gauge Bar */}
        <div className="mt-5">
          <div className="relative h-4 w-full overflow-hidden rounded-full bg-gradient-to-l from-clay via-gold to-olive p-0.5">
            <span
              className="absolute top-1/2 size-6 -translate-y-1/2 rounded-full border-3 border-ink bg-sand shadow-pop transition-all duration-500"
              style={{ right: `calc(${audit.gaugePct}% - 12px)` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-semibold text-ink-3">
            <span className="text-olive">سعر لقطة / اقتصادي</span>
            <span>السعر العادل ({audit.baseAvg.toLocaleString("ar-EG")} ج.م)</span>
            <span className="text-clay">مغالاة مرتفعة</span>
          </div>
        </div>

        <p className="mt-4 text-sm leading-7 text-ink-2">{audit.advice}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4">
          <Link
            href={`/requests?craft=${encodeURIComponent(craft)}&budgetMin=${audit.fairMin}&budgetMax=${audit.fairMax}`}
            className="btn btn-clay text-xs"
          >
            <Icon name="megaphone" className="size-4" />
            اطلب نفس الخدمة بالسعر العادل ({audit.fairMin}–{audit.fairMax} ج.م)
          </Link>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline text-xs"
          >
            <Icon name="whatsapp" className="size-4 text-olive" />
            شارك نتيجة الفحص على واتساب
          </a>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 2. INSTANT MILESTONE SMART CONTRACT PNG ("مُنشئ عقد الاتفاق والدفعات PNG")  */
/* ========================================================================== */

function SmartMilestoneContractGenerator() {
  const [customerName, setCustomerName] = useState("أحمد محمود");
  const [craftsmanName, setCraftsmanName] = useState("الأسطى أمير فتحي");
  const [craft, setCraft] = useState("نجارة");
  const [scope, setScope] = useState("تصنيع وتركيب مطبخ خشب 4 متر شامل المفصلات السوفت كلوز والدهان");
  const [totalAmount, setTotalAmount] = useState(12000);
  const [deliveryDays, setDeliveryDays] = useState(10);
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [busy, setBusy] = useState(false);

  const m1 = Math.round(totalAmount * 0.3);
  const m2 = Math.round(totalAmount * 0.4);
  const m3 = totalAmount - m1 - m2;
  const contractCode = `CNT-${(totalAmount % 9000) + 1000}-${deliveryDays}`;

  async function downloadContractPng() {
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      const W = 1200;
      const H = 920;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      await Promise.all([
        document.fonts.load('700 48px "Reem Kufi"'),
        document.fonts.load('600 26px "IBM Plex Sans Arabic"'),
      ]);

      ctx.fillStyle = "#f7f2e8";
      ctx.fillRect(0, 0, W, H);

      // Border frame
      ctx.strokeStyle = "#17140f";
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = "#c8553d";
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 40, W - 80, H - 80);

      // Header bar
      ctx.fillStyle = "#17140f";
      ctx.fillRect(40, 40, W - 80, 115);

      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.fillStyle = "#d99b3f";
      ctx.font = '700 24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText("منصة حِرفتي — وثيقة اتفاق وتنظيم دفعات آمنة", W - 75, 84);

      ctx.fillStyle = "#f7f2e8";
      ctx.font = '700 42px "Reem Kufi", sans-serif';
      ctx.fillText("عقد اتفاق تنفيذ أعمال وجدول سداد مرحلي", W - 75, 132);

      ctx.textAlign = "left";
      ctx.fillStyle = "#e0714c";
      ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(`كود العقد: ${contractCode}`, 75, 108);

      // Parties & Scope
      ctx.textAlign = "right";
      const rows = [
        ["الطرف الأول (العميل):", customerName],
        ["الطرف الثاني (الحرفي / المنفذ):", `${craftsmanName} (${craft})`],
        ["نطاق الأعمال المتفق عليها:", scope.slice(0, 75)],
        ["إجمالي القيمة المتفق عليها:", `${totalAmount.toLocaleString("ar-EG")} ج.م`],
        ["مدة التنفيذ المتفق عليها:", `${deliveryDays} يوم عمل من تاريخ الاستلام`],
        ["فترة الضمان بعد التسليم:", `${warrantyMonths} شهر على جودة المصنعية والتركيب`],
      ];

      let y = 215;
      for (const [k, v] of rows) {
        ctx.fillStyle = "#57503f";
        ctx.font = '600 24px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(k, W - 75, y);

        ctx.fillStyle = "#17140f";
        ctx.font = '700 25px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(v, W - 390, y);
        y += 52;
      }

      // 3 Milestones Boxes
      ctx.fillStyle = "#c8553d";
      ctx.font = '700 28px "Reem Kufi", sans-serif';
      ctx.fillText("جدول الدفعات المرحلية لحماية الطرفين (3 مراحل):", W - 75, 560);

      const milestones = [
        { title: "1. دفعة التعاقد والخامات (30%)", amount: m1, sub: "تُسدد عند بدء العمل وتشوين الخامات" },
        { title: "2. دفعة منتصف التنفيذ (40%)", amount: m2, sub: "تُسدد بعد إتمام التأسيس ونصف الأعمال" },
        { title: "3. دفعة التسليم النهائي (30%)", amount: m3, sub: "تُسدد بعد المعاينة والتجربة والرضا التام" },
      ];

      let bx = W - 75;
      const bw = 335;
      const bh = 155;
      for (const ms of milestones) {
        bx -= bw;
        ctx.fillStyle = "#fffdf8";
        ctx.fillRect(bx, 585, bw, bh);
        ctx.strokeStyle = "#17140f";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, 585, bw, bh);

        ctx.fillStyle = "#17140f";
        ctx.font = '700 21px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(ms.title, bx + bw - 18, 622);

        ctx.fillStyle = "#c8553d";
        ctx.font = '700 32px "Reem Kufi", sans-serif';
        ctx.fillText(`${ms.amount.toLocaleString("ar-EG")} ج.م`, bx + bw - 18, 672);

        ctx.fillStyle = "#57503f";
        ctx.font = '500 17px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(ms.sub, bx + bw - 18, 712);

        bx -= 22;
      }

      // QR & Signatures
      const qr = buildSlugQrMatrix(contractCode);
      const qrX = 75;
      const qrY = H - 155;
      const cell = 8;
      ctx.fillStyle = "#17140f";
      for (let r = 0; r < 11; r++) {
        for (let c = 0; c < 11; c++) {
          if (qr[r][c]) {
            ctx.fillRect(qrX + c * cell, qrY + r * cell, cell, cell);
          }
        }
      }

      ctx.fillStyle = "#17140f";
      ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(`توقيع العميل: ${customerName}`, W - 75, H - 95);
      ctx.fillText(`توقيع الحرفي: ${craftsmanName}`, W - 520, H - 95);

      ctx.fillStyle = "#57503f";
      ctx.font = '500 18px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(
        "تم تحرير هذه الوثيقة إلكترونياً عبر منصة حِرفتي (hirfati.eg) لحفظ حقوق العميل والحرفي.",
        W - 75,
        H - 55,
      );

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hirfati-contract-${contractCode}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card border-2 border-ink/15 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">حماية العميل والحرفي من أي خلاف</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">مُنشئ عقد الاتفاق والدفعات المرحلية الفوري (PNG)</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            قبل ما تبدأ الشغل وتدفع عربون، اعمل عقد اتفاق رسمي في 30 ثانية يقسم المبلغ على 3 دفعات
            مرتبطة بالإنجاز، ونزّله صورة PNG وابعته للحرفي على واتساب.
          </p>
        </div>
        <IconBadge name="shield" tone="gold" size="lg" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">اسم العميل</label>
          <input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">اسم الحرفي / الشركة</label>
          <input
            value={craftsmanName}
            onChange={(e) => setCraftsmanName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">التخصص</label>
          <input value={craft} onChange={(e) => setCraft(e.target.value)} className="input" />
        </div>
        <div className="sm:col-span-3">
          <label className="label">وصف الشغل والخامات المتفق عليها</label>
          <input value={scope} onChange={(e) => setScope(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label">إجمالي المبلغ المتفق عليه (ج.م)</label>
          <input
            type="number"
            min={200}
            step={100}
            value={totalAmount}
            onChange={(e) => setTotalAmount(Math.max(100, Number(e.target.value) || 0))}
            className="input font-bold text-clay"
          />
        </div>
        <div>
          <label className="label">مدة التنفيذ (بالأيام)</label>
          <input
            type="number"
            min={1}
            max={180}
            value={deliveryDays}
            onChange={(e) => setDeliveryDays(Math.max(1, Number(e.target.value) || 1))}
            className="input"
          />
        </div>
        <div>
          <label className="label">مدة الضمان (بالشهور)</label>
          <input
            type="number"
            min={0}
            max={60}
            value={warrantyMonths}
            onChange={(e) => setWarrantyMonths(Math.max(0, Number(e.target.value) || 0))}
            className="input"
          />
        </div>
      </div>

      {/* 3 Safe Milestones Preview */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            step: "الدفعة الأولى (30%)",
            title: "عربون وتشوين خامات",
            val: m1,
            tone: "border-clay/30 bg-clay/8",
          },
          {
            step: "الدفعة الثانية (40%)",
            title: "بعد إتمام التأسيس ونصف الشغل",
            val: m2,
            tone: "border-gold/40 bg-gold/10",
          },
          {
            step: "الدفعة الثالثة (30%)",
            title: "عند التسليم النهائي والتجربة",
            val: m3,
            tone: "border-olive/40 bg-olive/10",
          },
        ].map((item) => (
          <div key={item.step} className={`rounded-2xl border p-4 ${item.tone}`}>
            <span className="text-xs font-bold text-ink-3">{item.step}</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              {item.val.toLocaleString("ar-EG")} ج.م
            </p>
            <p className="mt-1 text-xs text-ink-2">{item.title}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink p-5 text-sand">
        <div>
          <p className="text-xs text-sand/70">كود التوثيق المرجعي: {contractCode}</p>
          <p className="text-sm font-bold">
            عقد جاهز للتحميل بصيغة PNG ومشاركته مع الحرفي على واتساب قبل بدء العمل
          </p>
        </div>
        <button
          type="button"
          onClick={downloadContractPng}
          disabled={busy}
          className="btn btn-clay text-xs"
        >
          <Icon name="download" className="size-4" />
          {busy ? "جاري تجهيز العقد..." : "تحميل عقد الاتفاق PNG"}
        </button>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. SNAP-TO-ANNOTATE PHOTO DEFECT PINNING ("تحديد العطل على الصورة")         */
/* ========================================================================== */

type DefectPin = { x: number; y: number; note: string };

const SAMPLE_IMAGES = [
  { label: "مطبخ خشب", url: "/images/gallery/work-6.jpg" },
  { label: "تكييف سبليت", url: "/images/crafts/craft-1.jpg" },
  { label: "سباكة وحمام", url: "/images/crafts/craft-2.jpg" },
  { label: "لوحة كهرباء", url: "/images/crafts/craft-3.jpg" },
];

function PhotoDefectAnnotator() {
  const [imgSrc, setImgSrc] = useState(SAMPLE_IMAGES[0].url);
  const [pins, setPins] = useState<DefectPin[]>([
    { x: 38, y: 46, note: "المفصلة هنا محتاجة تغيير سوفت كلوز" },
    { x: 68, y: 62, note: "تقشير في دهان الضلفة محتاج رش" },
  ]);
  const [currentNote, setCurrentNote] = useState("مكان العطل هنا يحتاج معاينة");
  const containerRef = useRef<HTMLDivElement>(null);

  function handleImageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!containerRef.current || pins.length >= 6) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPins((prev) => [
      ...prev,
      { x, y, note: currentNote.trim() || `نقطة عطل رقم ${prev.length + 1}` },
    ]);
  }

  function handleCustomFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImgSrc(reader.result);
        setPins([]);
      }
    };
    reader.readAsDataURL(file);
  }

  const compiledDescription = pins
    .map((p, i) => `نقطة (${i + 1}): ${p.note}`)
    .join(" — ");

  return (
    <div className="card border-2 border-ink/15 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">اشرح مشكلتك بدقة هندسية</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">راسم الأعطال التفاعلي على صورة المشكلة</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            ارفع صورة العطل أو اختار نموذج، واضغط مباشرة على مكان المشكلة في الصورة لوضع دبابيس
            مرقّمة (`#1`, `#2`) تشرح للحرفي كل تفصيلة قبل ما ييجي يعاين!
          </p>
        </div>
        <IconBadge name="camera" tone="teal" size="lg" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Interactive Image Canvas */}
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_IMAGES.map((s) => (
                <button
                  key={s.url}
                  type="button"
                  onClick={() => {
                    setImgSrc(s.url);
                    setPins([{ x: 48, y: 50, note: `معاينة ${s.label}` }]);
                  }}
                  className={`chip text-[11px] ${
                    imgSrc === s.url ? "border-clay bg-clay text-white" : ""
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <label className="btn btn-outline cursor-pointer px-3 py-1.5 text-xs">
              <Icon name="camera" className="size-3.5 text-clay" />
              ارفع صورة من جهازك
              <input
                type="file"
                accept="image/*"
                onChange={handleCustomFile}
                className="hidden"
              />
            </label>
          </div>

          <div
            ref={containerRef}
            onClick={handleImageClick}
            className="relative aspect-video cursor-crosshair select-none overflow-hidden rounded-3xl border-2 border-ink bg-ink shadow-pop"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt="تحديد مكان العطل"
              className="h-full w-full object-cover opacity-90"
              draggable={false}
            />
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-[11px] font-bold text-sand backdrop-blur-xs">
              اضغط في أي مكان على الصورة لإضافة دبوس شرح ({pins.length}/6)
            </span>

            {pins.map((pin, idx) => (
              <div
                key={idx}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                onClick={(e) => e.stopPropagation()}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
              >
                <span className="grid size-8 place-items-center rounded-full border-2 border-sand bg-clay font-display text-sm font-bold text-white shadow-pop animate-pulse-ring">
                  {idx + 1}
                </span>
                <span className="pointer-events-none absolute bottom-10 left-1/2 z-20 w-44 -translate-x-1/2 rounded-xl bg-ink/95 p-2 text-center text-[11px] font-semibold text-sand shadow-pop">
                  {pin.note}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pins List & Export to Request */}
        <div className="flex flex-col justify-between rounded-3xl border border-ink/12 bg-sand-2/70 p-5">
          <div>
            <label className="label">وصف الدبوس القادم قبل الضغط على الصورة:</label>
            <input
              value={currentNote}
              onChange={(e) => setCurrentNote(e.target.value)}
              placeholder="مثلاً: هنا مكان تسريب المياه…"
              className="input text-xs"
            />

            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs font-bold text-ink">النقاط المحددة على الصورة ({pins.length}):</p>
              {pins.length ? (
                <button
                  type="button"
                  onClick={() => setPins([])}
                  className="text-[11px] font-semibold text-clay hover:underline"
                >
                  مسح كل النقاط
                </button>
              ) : null}
            </div>

            <ul className="mt-2.5 space-y-2">
              {pins.map((pin, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl border border-ink/10 bg-[#fffdf8] p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-clay font-bold text-white">
                      {idx + 1}
                    </span>
                    <input
                      value={pin.note}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPins((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, note: val } : item)),
                        );
                      }}
                      className="w-full bg-transparent font-medium text-ink focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPins((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-ink-3 hover:text-clay"
                    aria-label="حذف النقطة"
                  >
                    <Icon name="close" className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 border-t border-ink/10 pt-4">
            <Link
              href={`/requests?q=${encodeURIComponent(compiledDescription)}`}
              className="btn btn-clay w-full text-xs"
            >
              <Icon name="megaphone" className="size-4" />
              أرسل هذه النقاط في طلب عرض سعر فوري
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. CRAFTSMAN VIRAL MARKETING & REELS STUDIO ("استوديو إعلانات وريلز الحرفي") */
/* ========================================================================== */

const CAMPAIGN_THEMES = [
  {
    key: "summer_ac",
    title: "عرض الصيف لصيانة وشحن التكييفات",
    badge: "خصم 25% لفترة محدودة",
    craft: "تكييف وصيانة",
    bg1: "#0f2027",
    bg2: "#203a43",
    accent: "#48cae4",
  },
  {
    key: "bride_finish",
    title: "باقة تشطيب العرائس وتجديد الشقق",
    badge: "معاينة ومقايسة مجانية",
    craft: "دهان وديكور",
    bg1: "#1b1611",
    bg2: "#3c281d",
    accent: "#e0714c",
  },
  {
    key: "emergency_24",
    title: "طوارئ سباكة وكهرباء 24 ساعة",
    badge: "نوصلك خلال 30 دقيقة",
    craft: "سباكة",
    bg1: "#14213d",
    bg2: "#1f3a52",
    accent: "#fca311",
  },
  {
    key: "kitchen_pro",
    title: "تفصيل وتجديد المطابخ الخشب المودرن",
    badge: "ضمان 3 سنوات على الشغل",
    craft: "نجارة",
    bg1: "#1b261e",
    bg2: "#2d4032",
    accent: "#d99b3f",
  },
];

function CraftsmanViralAdStudio() {
  const [theme, setTheme] = useState(CAMPAIGN_THEMES[0]);
  const [name, setName] = useState("الأسطى أمير فتحي");
  const [city, setCity] = useState("القاهرة والجيزة");
  const [phone, setPhone] = useState("01012345678");
  const [headline, setHeadline] = useState(CAMPAIGN_THEMES[0].title);
  const [offerBadge, setOfferBadge] = useState(CAMPAIGN_THEMES[0].badge);
  const [copied, setCopied] = useState(false);

  const reelsScript = `🎬 سكريبت ريلز / تيك توك (30 ثانية) جاهز للتصوير:

⏱️ [أول 3 ثواني - خطاف بصري Hook]:
(صوّر المشكلة قبل الشغل عن قرب)
"لو بتعمل ${theme.craft} في شقتك في ${city}، إوعى تقع في الغلطة دي عشان بتكلفك ضعف التمن!"

⏱️ [من ثانية 4 إلى 18 - عرض الاحترافية]:
(اعرض لقطة سريعة وإنت بتشتغل بالعدّة وبعدين النتيجة النهائية)
"أنا ${name}، متخصص ${theme.craft} موثّق على منصة حِرفتي. بنشتغل بخامات أصلية وبنسلّمك شهادة ضمان رسمية على الشغل."

⏱️ [آخر 8 ثواني - العرض والدعوة للتفاعل CTA]:
"بمناسبة الموسم عملنا (${offerBadge}). ادخل دلوقتي على ملفي في منصة حِرفتي أو كلمني على ${phone} واطلب معاينتك!"`;

  async function downloadPosterPng() {
    const canvas = document.createElement("canvas");
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    await Promise.all([
      document.fonts.load('700 68px "Reem Kufi"'),
      document.fonts.load('700 36px "IBM Plex Sans Arabic"'),
    ]);

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bg1);
    grad.addColorStop(1, theme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Glow circle
    const rad = ctx.createRadialGradient(W * 0.5, H * 0.35, 20, W * 0.5, H * 0.35, 520);
    rad.addColorStop(0, "rgba(255,255,255,0.12)");
    rad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // Border
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    ctx.direction = "rtl";
    ctx.textAlign = "center";

    // Top Brand
    ctx.fillStyle = theme.accent;
    ctx.font = '700 34px "Reem Kufi", sans-serif';
    ctx.fillText("منصة حِرفتي • حرفيون موثّقون في مصر", W / 2, 140);

    // Offer Badge
    ctx.fillStyle = theme.accent;
    ctx.fillRect(W / 2 - 260, 210, 520, 76);
    ctx.fillStyle = theme.bg1;
    ctx.font = '700 36px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(offerBadge, W / 2, 260);

    // Headline
    ctx.fillStyle = "#f7f2e8";
    ctx.font = '700 64px "Reem Kufi", sans-serif';
    ctx.fillText(headline.slice(0, 32), W / 2, 430);
    if (headline.length > 32) {
      ctx.fillText(headline.slice(32, 64), W / 2, 520);
    }

    // Craftsman Name & City
    ctx.fillStyle = theme.accent;
    ctx.font = '700 54px "Reem Kufi", sans-serif';
    ctx.fillText(name, W / 2, 700);

    ctx.fillStyle = "rgba(247,242,232,0.82)";
    ctx.font = '600 34px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`تخصص ${theme.craft} • نخدم جميع مناطق ${city}`, W / 2, 775);

    // Trust Pillars
    ctx.fillStyle = "#f7f2e8";
    ctx.font = '600 30px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText("✓ هوية موثقة   •   ✓ أسعار واضحة   •   ✓ شهادة ضمان على الشغل", W / 2, 910);

    // Phone CTA Bar
    ctx.fillStyle = "#f7f2e8";
    ctx.fillRect(140, 1020, W - 280, 120);
    ctx.fillStyle = theme.bg1;
    ctx.font = '700 44px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`للحجز والمعاينة: ${phone}`, W / 2, 1095);

    ctx.fillStyle = "rgba(247,242,232,0.6)";
    ctx.font = '500 26px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText("اطلب خدمتك أو قارن عروض الأسعار عبر hirfati.eg", W / 2, 1235);

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hirfati-promo-${theme.key}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="card border-2 border-ink/15 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">أدوات ترويج ذاتي للحرفيين والمسوقين</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">
            استوديو تصميم بوسترات العروض وسكريبتات التيك توك والريلز
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            صمّم بوستر إعلاني جاهز للنشر على فيسبوك وحالات واتساب في ثانية، واحصل على سكريبت فيديو
            ريلز مدته 30 ثانية يجذب آلاف المشاهدات!
          </p>
        </div>
        <IconBadge name="megaphone" tone="clay" size="lg" />
      </div>

      {/* Campaign Presets */}
      <div className="mt-5 flex flex-wrap gap-2">
        {CAMPAIGN_THEMES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              setTheme(c);
              setHeadline(c.title);
              setOfferBadge(c.badge);
            }}
            className={`chip py-1.5 text-xs ${
              theme.key === c.key ? "border-clay bg-clay text-white" : ""
            }`}
          >
            <Icon name={craftIcon(c.craft)} className="size-3.5" />
            {c.title}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Form & Reels Script */}
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">اسم الحرفي أو الشركة</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">المحافظة / النطاق</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">عنوان العرض الرئيسي</label>
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label">شارة الخصم + رقم الهاتف</label>
              <div className="flex gap-2">
                <input
                  value={offerBadge}
                  onChange={(e) => setOfferBadge(e.target.value)}
                  className="input"
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input w-36"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Viral Reels Script Box */}
          <div className="rounded-2xl border border-ink/12 bg-sand-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-clay">
                🎥 سكريبت ريلز وتيك توك فيروسي جاهز للتصوير:
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(reelsScript);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="chip text-[11px] hover:border-clay"
              >
                {copied ? "تم النسخ ✓" : "نسخ السكريبت"}
              </button>
            </div>
            <pre className="mt-2.5 whitespace-pre-wrap font-sans text-xs leading-6 text-ink-2">
              {reelsScript}
            </pre>
          </div>
        </div>

        {/* Live Poster Preview */}
        <div className="flex flex-col items-center justify-between">
          <div
            className="relative flex aspect-[4/5] w-full max-w-sm flex-col items-center justify-between overflow-hidden rounded-3xl border-4 p-6 text-center shadow-pop"
            style={{
              background: `linear-gradient(145deg, ${theme.bg1}, ${theme.bg2})`,
              borderColor: theme.accent,
              color: "#f7f2e8",
            }}
          >
            <span className="text-xs font-bold tracking-wide" style={{ color: theme.accent }}>
              منصة حِرفتي • حرفيون موثّقون
            </span>

            <div>
              <span
                className="inline-block rounded-full px-4 py-1 text-xs font-bold"
                style={{ backgroundColor: theme.accent, color: theme.bg1 }}
              >
                {offerBadge}
              </span>
              <h3 className="mt-4 font-display text-2xl leading-snug text-white">{headline}</h3>
              <p className="mt-3 font-display text-xl font-bold" style={{ color: theme.accent }}>
                {name}
              </p>
              <p className="mt-1 text-xs opacity-80">
                تخصص {theme.craft} • {city}
              </p>
            </div>

            <div className="w-full space-y-2">
              <div
                className="rounded-2xl py-2.5 text-sm font-bold"
                style={{ backgroundColor: "#f7f2e8", color: theme.bg1 }}
              >
                للحجز والمعاينة: <span dir="ltr">{phone}</span>
              </div>
              <p className="text-[10px] opacity-65">hirfati.eg — شهادة ضمان على كل خدمة</p>
            </div>
          </div>

          <button
            type="button"
            onClick={downloadPosterPng}
            className="btn btn-clay mt-4 w-full max-w-sm text-xs"
          >
            <Icon name="download" className="size-4" />
            تحميل البوستر الإعلاني عالي الدقة (1080×1350 PNG)
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. 60-SECOND HOME SAFETY & HEALTH SCORE ("فحص أمان وصحة شقتك")             */
/* ========================================================================== */

const HEALTH_CHECKS = [
  {
    id: "elec_panel",
    title: "هل لوحة الكهرباء فيها قاطع أوتوماتيك فرعي سليم لكل تكييف وسخان؟",
    craft: "كهرباء",
    risk: "خطر سخونة الأسلاك أو قفلة كهربائية وقت الذروة في الصيف",
  },
  {
    id: "water_valves",
    title: "هل جربت قفل وفتح محابس المياه الرئيسية والدفن خلال آخر 6 شهور؟",
    craft: "سباكة",
    risk: "تكلس المحابس يمنع قفل المياه بسرعة عند حدوث أي كسر مفاجئ",
  },
  {
    id: "ac_wash",
    title: "هل تم غسيل فلاتر ومبخر التكييفات ومراجعة خرطوم الصرف قبل الموسم؟",
    craft: "تكييف وصيانة",
    risk: "استهلاك كهرباء أعلى بـ 30% واحتمال تسريب مياه على الحائط",
  },
  {
    id: "bath_grout",
    title: "هل سقيّة وفواصل سيراميك أرضية الحمام والمطبخ كاملة بدون فراغات؟",
    craft: "سيراميك وبلاط",
    risk: "تسرب مياه تحت السيراميك يؤدي لظهور رطوبة ونشع في سقف الجار والدهانات",
  },
  {
    id: "kitchen_hinges",
    title: "هل ضلف المطبخ والأبواب بتقفل بسلاسة بدون احتكاك أو ميل؟",
    craft: "نجارة",
    risk: "ترك المفصلة المائلة يكسر مسمار التثبيت في الخشب نفسه",
  },
  {
    id: "wall_cracks",
    title: "هل الحوائط حول الشبابيك والحمام خالية من أي تقشير أو رطوبة؟",
    craft: "دهان وديكور",
    risk: "بداية الرطوبة علاجها بسيط بالعزل، وتأجيلها يتلف المحارة بالكامل",
  },
];

function ApartmentHealthCheck() {
  const [checked, setChecked] = useState<Record<string, boolean>>({
    elec_panel: true,
    water_valves: true,
    ac_wash: false,
    bath_grout: true,
    kitchen_hinges: true,
    wall_cracks: false,
  });

  const passedCount = Object.values(checked).filter(Boolean).length;
  const score = Math.round((passedCount / HEALTH_CHECKS.length) * 100);
  const missing = HEALTH_CHECKS.filter((c) => !checked[c.id]);

  return (
    <div className="card border-2 border-ink/15 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">الوقاية توفر 70% من مصاريف الصيانة</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">فحص أمان وصحة شقتك في 60 ثانية</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            جاوب على 6 نقاط سريعة في شقتك وشوف مؤشر الأمان الهندسي والأعطال الصامتة اللي محتاجة
            لحاق قبل ما تكبر.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sand">
          <span className="stat-num text-3xl text-gold">{score}%</span>
          <span className="text-xs text-sand/75">مؤشر أمان الشقة</span>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {HEALTH_CHECKS.map((item) => {
          const isOk = Boolean(checked[item.id]);
          return (
            <label
              key={item.id}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-all ${
                isOk
                  ? "border-olive/35 bg-olive/8"
                  : "border-clay/35 bg-clay/8"
              }`}
            >
              <input
                type="checkbox"
                checked={isOk}
                onChange={(e) =>
                  setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))
                }
                className="mt-1 size-4 accent-olive"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink">{item.title}</p>
                {!isOk ? (
                  <p className="mt-1 text-[11px] font-semibold text-clay">
                    ⚠️ المخاطرة: {item.risk}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-olive">✓ آمن ومستقر</p>
                )}
              </div>
            </label>
          );
        })}
      </div>

      {missing.length ? (
        <div className="mt-6 rounded-2xl bg-ink p-5 text-sand">
          <p className="text-xs font-bold text-gold">
            توصية مهندسي حِرفتي ({missing.length} نقاط تحتاج فحص وقائي):
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {missing.map((m) => (
              <Link
                key={m.id}
                href={`/craftsmen?craft=${encodeURIComponent(m.craft)}`}
                className="btn btn-clay px-3.5 py-2 text-xs"
              >
                <Icon name={craftIcon(m.craft)} className="size-3.5" />
                اطلب فحص {m.craft} الآن
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-olive/40 bg-olive/10 p-4 text-center text-sm font-bold text-olive">
          🎉 ممتاز! شقتك في حالة أمان وصيانة مثالية 100%.
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 6. VIRAL REFERRAL & GIFT CARD PNG ("كارت هدية وترشيح لصاحبك PNG")           */
/* ========================================================================== */

function ReferralGiftCardGenerator() {
  const [senderName, setSenderName] = useState("السيد حسن");
  const [friendName, setFriendName] = useState("محمد علي");
  const [occasion, setOccasion] = useState("مبروك الشقة الجديدة 🏡");
  const code = `GIFT-${senderName.length * 17 + 200}`;

  async function downloadGiftCard() {
    const canvas = document.createElement("canvas");
    const W = 1080;
    const H = 640;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    await Promise.all([
      document.fonts.load('700 54px "Reem Kufi"'),
      document.fonts.load('700 28px "IBM Plex Sans Arabic"'),
    ]);

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#17140f");
    grad.addColorStop(1, "#33251a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#d99b3f";
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    ctx.direction = "rtl";
    ctx.textAlign = "right";

    ctx.fillStyle = "#d99b3f";
    ctx.font = '700 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`بطاقة إهداء خاصة • ${occasion}`, W - 75, 110);

    ctx.fillStyle = "#f7f2e8";
    ctx.font = '700 54px "Reem Kufi", sans-serif';
    ctx.fillText(`إهداء إلى: ${friendName}`, W - 75, 195);

    ctx.fillStyle = "#e0714c";
    ctx.font = '700 42px "Reem Kufi", sans-serif';
    ctx.fillText("خصم 15% + معاينة أولوية مجانية على أول طلب صيانة أو تشطيب", W - 75, 290);

    ctx.fillStyle = "rgba(247,242,232,0.8)";
    ctx.font = '500 26px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`مقدمة بكل الود من: ${senderName} عبر منصة حِرفتي (hirfati.eg)`, W - 75, 375);

    // Code box
    ctx.fillStyle = "#d99b3f";
    ctx.fillRect(W - 435, 435, 360, 82);
    ctx.fillStyle = "#17140f";
    ctx.textAlign = "center";
    ctx.font = '700 34px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`كود الهدية: ${code}`, W - 255, 488);

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hirfati-gift-${code}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="card border-2 border-ink/15 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">التسويق الفيروسي بين الأصدقاء والجيران</span>
          <h2 className="mt-2 text-2xl sm:text-3xl">مولّد كارت هدية وترشيح الأصدقاء (PNG)</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            صاحبك نقل شقة جديدة أو بيشطب؟ صمّم له كارت هدية باسمه وحمّله PNG وابعتهوله على واتساب!
          </p>
        </div>
        <IconBadge name="heart" tone="gold" size="lg" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">اسمك (المُهدي)</label>
          <input
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">اسم صديقك / جارك</label>
          <input
            value={friendName}
            onChange={(e) => setFriendName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">المناسبة</label>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="input"
          >
            <option value="مبروك الشقة الجديدة 🏡">مبروك الشقة الجديدة 🏡</option>
            <option value="هدية صيانة قبل الصيف ☀️">هدية صيانة قبل الصيف ☀️</option>
            <option value="هدية تشطيب العريس 💍">هدية تشطيب العريس 💍</option>
            <option value="هدية لأجدع جار 🤝">هدية لأجدع جار 🤝</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-gold/50 bg-ink p-6 text-sand">
        <div>
          <span className="text-xs font-bold text-gold">{occasion}</span>
          <h3 className="mt-1 text-2xl text-sand">إهداء إلى {friendName} — من {senderName}</h3>
          <p className="mt-1 text-xs text-sand/75">
            كود التفعيل: <strong className="text-clay-2">{code}</strong> • خصم 15% على أول خدمة
          </p>
        </div>
        <button type="button" onClick={downloadGiftCard} className="btn btn-clay text-xs">
          <Icon name="download" className="size-4" />
          تحميل كارت الهدية PNG
        </button>
      </div>
    </div>
  );
}
