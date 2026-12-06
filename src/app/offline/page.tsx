import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { ConnectionRetry } from "@/components/connection-retry";
import { StatePage } from "@/components/state-page";

export const metadata: Metadata = { title: "بدون اتصال", robots: { index: false, follow: false } };

const TIPS = [
  { icon: "zap", text: "اتأكد إن الواي فاي أو بيانات الموبايل شغالة" },
  { icon: "refresh", text: "اقفل وضع الطيران وافتحه تاني" },
  { icon: "heart", text: "الصفحات اللي زرتها قبل كده ممكن تفتح من غير نت" },
];

export default function OfflinePage() {
  return (
    <StatePage
      image="/images/states/offline.png"
      imageAlt="فني كهرباء بيوصّل سلك مقطوع"
      badge="بدون إنترنت"
      title={
        <>
          النت <span className="text-clay">فصل</span>… وإحنا مستنيينك
        </>
      }
      description="مش قادرين نوصل للإنترنت دلوقتي. أول ما الاتصال يرجع هنرجّعك تلقائياً لنفس المكان."
      actions={<ConnectionRetry />}
    >
      <ul className="mx-auto grid max-w-xl gap-2.5 text-right lg:mx-0">
        {TIPS.map((tip) => (
          <li key={tip.text} className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-[#fffdf8]/80 px-4 py-3 text-sm text-ink-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-clay/10 text-clay">
              <Icon name={tip.icon} className="size-4" />
            </span>
            {tip.text}
          </li>
        ))}
      </ul>
    </StatePage>
  );
}
