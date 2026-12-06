import type { Metadata } from "next";
import Link from "next/link";
import { EmergencySosDispatcher } from "@/components/emergency-sos";
import { Icon } from "@/components/icons";
import { getCraftsmen } from "@/lib/safe-data";
import { publicCraftsman } from "@/lib/data";

export const metadata: Metadata = {
  title: "حرفي الطوارئ 24 ساعة",
  description:
    "خدمات عاجلة لأعطال الكهرباء وتسربات المياه والتكييف والنجارة، مع حرفيين متاحين الآن وأوقات استجابة واضحة.",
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
          <span className="eyebrow text-clay">طوارئ 24 ساعة</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">عطل مفاجئ؟ لاقي حرفي متاح دلوقتي</h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            تسريب مياه، انقطاع كهرباء، تكييف وقف… اختار نوع العطل الطارئ عشان تشوف إرشادات الأمان
            الفورية وتتواصل مع أسرع حرفي متاح في منطقتك.
          </p>
        </div>
        <Link href="/requests?urgent=1" className="btn btn-clay">
          <Icon name="zap" className="size-4" />
          انشر طلب طوارئ عاجل
        </Link>
      </div>

      <EmergencySosDispatcher list={list.map(publicCraftsman)} />
    </section>
  );
}
