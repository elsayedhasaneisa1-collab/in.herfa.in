"use client";

import { useState } from "react";
import { buildQrMatrix } from "@/lib/qr";
import { SITE_HOST, SITE_URL } from "@/lib/site-url";
import { Icon, IconBadge } from "@/components/icons";
import { whatsappLink } from "@/lib/utils";

export type WarrantyData = {
  trackingCode: string;
  customerName: string;
  craftsmanName: string;
  craftsmanPhone?: string;
  craft: string;
  title: string;
  price?: number;
  completedDate: string;
  warrantyMonths?: number;
};

export function DigitalWarrantyCertificate({ data }: { data: WarrantyData }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const months = data.warrantyMonths || 6;
  const certNo = `WRN-${data.trackingCode.replace("HRF-", "")}-${new Date().getFullYear()}`;
  // real QR → tracking page pre-filled with this request code
  const qr = buildQrMatrix(`${SITE_URL}/track?code=${encodeURIComponent(data.trackingCode || "")}`);

  async function downloadWarrantyPng() {
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      const W = 1200;
      const H = 760;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      await Promise.all([
        document.fonts.load('700 54px "Reem Kufi"'),
        document.fonts.load('600 28px "IBM Plex Sans Arabic"'),
      ]);

      // Background
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#17140f");
      bg.addColorStop(1, "#262018");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Gold double border
      ctx.strokeStyle = "#d99b3f";
      ctx.lineWidth = 4;
      ctx.strokeRect(32, 32, W - 64, H - 64);
      ctx.strokeStyle = "rgba(217, 155, 63, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(46, 46, W - 92, H - 92);

      ctx.direction = "rtl";
      ctx.textAlign = "right";

      // Header
      ctx.fillStyle = "#d99b3f";
      ctx.font = '700 28px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText("منصة حِرفتي — شهادة ضمان خدمة معتمدة", W - 80, 110);

      ctx.fillStyle = "#f7f2e8";
      ctx.font = '700 56px "Reem Kufi", sans-serif';
      ctx.fillText("وثيقة ضمان جودة التنفيذ", W - 80, 180);

      // Cert Number pill
      ctx.textAlign = "left";
      ctx.fillStyle = "#e0714c";
      ctx.font = '700 24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(`رقم الوثيقة: ${certNo}`, 80, 110);

      // QR Code on left
      const qrSize = 130;
      const qrX = 80;
      const qrY = 140;
      ctx.fillStyle = "#f7f2e8";
      ctx.fillRect(qrX, qrY, qrSize, qrSize);
      const cell = (qrSize - 20) / qr.length;
      ctx.fillStyle = "#17140f";
      for (let r = 0; r < qr.length; r++) {
        for (let c = 0; c < qr.length; c++) {
          if (qr[r][c]) {
            ctx.fillRect(qrX + 10 + c * cell, qrY + 10 + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }

      // Details grid
      ctx.textAlign = "right";
      const rows = [
        ["الخدمة المنفذة:", `${data.title} (${data.craft})`],
        ["اسم العميل المستفيد:", data.customerName],
        ["الحرفي / الجهة المنفذة:", data.craftsmanName],
        ["قيمة التعاقد المعتمدة:", data.price ? `${data.price.toLocaleString("ar-EG-u-nu-latn")} ج.م` : "حسب الاتفاق الموثق"],
        ["تاريخ التسليم وبداية الضمان:", data.completedDate],
        ["مدة سريان الضمان:", `${months} شهور ضد عيوب المصنعية والتركيب`],
      ];

      let y = 275;
      for (const [label, value] of rows) {
        ctx.fillStyle = "rgba(247, 242, 232, 0.65)";
        ctx.font = '500 25px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(label, W - 80, y);

        ctx.fillStyle = "#f7f2e8";
        ctx.font = '700 27px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(value, W - 380, y);
        y += 58;
      }

      // Gold Warranty Stamp Seal
      ctx.save();
      ctx.beginPath();
      ctx.arc(165, H - 150, 74, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(217, 155, 63, 0.16)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#d99b3f";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#d99b3f";
      ctx.font = '700 22px "Reem Kufi", sans-serif';
      ctx.fillText("ضمان موثّق", 165, H - 158);
      ctx.font = '700 26px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(`${months} شهور`, 165, H - 126);
      ctx.restore();

      // Footer note
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(247, 242, 232, 0.55)";
      ctx.font = '400 20px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(
        `كود التتبع المرجعي على المنصة: ${data.trackingCode} • للتحقق عبر ${SITE_HOST}/track`,
        W - 80,
        H - 72,
      );

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hirfati-warranty-${data.trackingCode}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setDone(true);
      setTimeout(() => setDone(false), 3000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card relative overflow-hidden border-2 border-gold/50 bg-gradient-to-br from-[#1b1611] to-[#2b2217] p-6 text-sand shadow-pop">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <IconBadge name="shield" tone="gold" size="lg" />
          <div>
            <span className="text-xs font-bold text-gold">وثيقة ضمان رقمية #{certNo}</span>
            <h3 className="mt-0.5 text-2xl text-sand">شهادة ضمان جودة التنفيذ ({months} شهور)</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={downloadWarrantyPng}
          disabled={busy}
          className="btn btn-clay px-4 py-2.5 text-xs"
        >
          <Icon name="download" className="size-4" />
          {busy ? "جاري إصدار الشهادة…" : done ? "تم تحميل الشهادة" : "تحميل شهادة الضمان PNG"}
          {done && !busy ? <Icon name="check" className="size-4" /> : null}
        </button>
      </div>

      <div className="mt-5 grid gap-3 border-t border-sand/15 pt-4 text-xs sm:grid-cols-3">
        <div>
          <span className="text-sand/60">العميل المستفيد:</span>
          <p className="mt-0.5 font-bold text-sand">{data.customerName}</p>
        </div>
        <div>
          <span className="text-sand/60">الحرفي المنفذ:</span>
          <p className="mt-0.5 font-bold text-gold">{data.craftsmanName}</p>
        </div>
        <div>
          <span className="text-sand/60">نطاق الضمان:</span>
          <p className="mt-0.5 font-bold text-sand">{months} شهور على المصنعية والتركيب</p>
        </div>
      </div>
    </div>
  );
}

/** Feature #20 & #23: Interactive Order Quick-Chat Notes + WhatsApp Summary Share */
export function OrderQuickActionsPanel({
  trackingCode,
  title,
  craft,
  city,
  quotesCount,
  bestPrice,
  craftsmanPhone,
  craftsmanName,
}: {
  trackingCode: string;
  title: string;
  craft: string;
  city: string;
  quotesCount: number;
  bestPrice?: number;
  craftsmanPhone?: string;
  craftsmanName?: string;
}) {
  const [notes, setNotes] = useState<Array<{ sender: string; text: string; time: string }>>([
    {
      sender: "النظام",
      text: `تم تسجيل الطلب ${trackingCode} وإشعار الحرفيين الموثقين في ${city}.`,
      time: "منذ قليل",
    },
  ]);
  const [msg, setMsg] = useState("");

  const QUICK_TEMPLATES = [
    "المعاينة متاحة اليوم بعد الساعة 5 مساءً",
    "يرجى إحضار كتالوج الخامات والألوان معك",
    "العنوان بالتفصيل بجوار المحطة الرئيسية",
    "هل السعر يشمل قطع الغيار والتركيب بالكامل؟",
  ];

  function addQuickNote(text: string) {
    if (!text.trim()) return;
    setNotes((prev) => [
      ...prev,
      {
        sender: "العميل",
        text: text.trim(),
        time: new Date().toLocaleTimeString("ar-EG-u-nu-latn", { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setMsg("");
  }

  const summaryText = `📋 ملخص طلب خدمة على حِرفتي (${trackingCode}):
• الخدمة: ${title} (${craft} - ${city})
• عدد عروض الأسعار المستلمة: ${quotesCount} عروض${
    bestPrice ? `\n• أفضل عرض سعر حتى الآن: ${bestPrice.toLocaleString("ar-EG-u-nu-latn")} ج.م` : ""
  }`;

  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <IconBadge name="chat" tone="teal" size="md" />
          <div>
            <h3 className="text-lg">ملاحظات ومحادثة الطلب السريعة</h3>
            <p className="text-xs text-ink-3">أرسل تعليمات سريعة للحرفي أو شارك ملخص العروض</p>
          </div>
        </div>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline px-3.5 py-2 text-xs"
        >
          <Icon name="share" className="size-3.5 text-olive" />
          مشاركة ملخص العروض واتساب
        </a>
      </div>

      {/* Quick Templates */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {QUICK_TEMPLATES.map((tpl) => (
          <button
            key={tpl}
            type="button"
            onClick={() => addQuickNote(tpl)}
            className="chip text-micro hover:border-clay hover:text-clay"
          >
            + {tpl}
          </button>
        ))}
      </div>

      {/* Timeline log */}
      <div className="mt-4 space-y-2 rounded-2xl bg-sand-2 p-4 text-xs">
        {notes.map((n, idx) => (
          <div key={idx} className="flex items-start justify-between gap-2 border-b border-ink/8 pb-2 last:border-b-0 last:pb-0">
            <div>
              <span className="font-bold text-clay">{n.sender}: </span>
              <span className="text-ink-2">{n.text}</span>
            </div>
            <span className="shrink-0 text-micro text-ink-3">{n.time}</span>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          addQuickNote(msg);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder="اكتب ملاحظة عن الموعد أو العنوان…"
          className="input text-xs"
        />
        <button type="submit" className="btn btn-primary shrink-0 px-4 py-2 text-xs">
          <Icon name="send" className="size-3.5" />
          إضافة
        </button>
        {craftsmanPhone ? (
          <a
            href={whatsappLink(
              craftsmanPhone,
              `بخصوص طلب ${trackingCode} (${title}): ${msg || "تأكيد موعد الزيارة"}`,
            )}
            target="_blank"
            rel="noreferrer"
            className="btn btn-clay shrink-0 px-4 py-2 text-xs"
          >
            <Icon name="whatsapp" className="size-3.5" />
            إرسال لـ {craftsmanName?.split(" ")[0] || "الحرفي"}
          </a>
        ) : null}
      </form>
    </div>
  );
}
