import type { Metadata } from "next";
import Link from "next/link";
import { CraftsmanCard } from "@/components/craftsman-card";
import { Icon } from "@/components/icons";
import { getCraftsmen } from "@/lib/data";

export const metadata: Metadata = {
  title: "حرفي الطوارئ",
  description: "خدمات عاجلة لأعطال الكهرباء وتسربات المياه والتكييف، مع حرفيين متاحين الآن وأوقات استجابة واضحة.",
  alternates: { canonical: "/emergency" },
};

export const revalidate = 60;

export default async function EmergencyPage() {
  const emergency = await getCraftsmen({ emergencyOnly: true, sort: "top", limit: 12 });
  const available = await getCraftsmen({ availableOnly: true, sort: "top", limit: 12 });
  const list = emergency.length ? emergency : available;

  return (
    <section className="shell py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">حرفي الطوارئ</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">عطل مفاجئ؟ لاقي حرفي متاح دلوقتي</h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            تسريب مياه، انقطاع كهرباء، تكييف وقف… حرفيين بيعلنوا توفرهم للطوارئ ووقت استجابتهم
            واضح على ملفاتهم.
          </p>
        </div>
        <Link href="/requests?urgent=1" className="btn btn-clay">
          ⚡ اطلب حرفي الآن
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {["كهرباء", "سباكة", "تكييف وصيانة", "أجهزة منزلية"].map((c) => (
          <Link key={c} href={`/craftsmen?craft=${encodeURIComponent(c)}&avail=1`} className="chip">
            {c}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => (
          <div key={c.id} className="relative">
            <span className="absolute -top-2 right-4 z-10 rounded-full bg-clay px-3 py-1 text-[11px] font-bold text-white shadow-soft">
              استجابة ~{c.responseMinutes} دقيقة
            </span>
            <CraftsmanCard craftsman={c} />
          </div>
        ))}
        {!list.length ? (
          <p className="card p-10 text-center text-ink-3 sm:col-span-2 lg:col-span-3">
            مفيش حرفيين طوارئ متاحين حالياً — انشر طلب عاجل وهيوصل إشعار فوري للمتاحين.
          </p>
        ) : null}
      </div>
    </section>
  );
}
