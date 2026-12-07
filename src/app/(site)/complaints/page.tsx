import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { ComplaintForm } from "@/components/complaint-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "الشكاوي والاقتراحات — حِرفتي",
  description: "ابعت شكوى أو اقتراح لفريق حِرفتي — كل رسالة بتتراجع وبتوصل الإدارة فوراً.",
};

export default async function ComplaintsPage() {
  const user = await getCurrentUser();
  return (
    <section className="shell max-w-3xl py-10">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl">الشكاوي والاقتراحات</h1>
        <p className="mt-2 text-sm leading-7 text-ink-2">
          منتج مخالف؟ حرفي مابيردش؟ فكرة تحسّن الموقع؟ اكتبها هنا — الرسالة بتوصل فريق المنصة
          فوراً وبتفضل متابَعة لحد ما تتقفل.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { icon: "clock", title: "رد سريع", body: "بنراجع الرسائل يومياً، والأولوية للمخالفات." },
          { icon: "shield", title: "سرية", body: "بياناتك بتظهر لفريق الإشراف فقط، مش للمستخدمين." },
          { icon: "check", title: "متابعة", body: "كل شكوى ليها حالة: مفتوحة / تحت المراجعة / مقفولة." },
        ].map((item) => (
          <div key={item.title} className="card p-4">
            <span className="grid size-9 place-items-center rounded-xl bg-clay/10 text-clay">
              <Icon name={item.icon} className="size-4.5" />
            </span>
            <h2 className="mt-2 text-sm font-bold">{item.title}</h2>
            <p className="mt-1 text-micro leading-6 text-ink-3">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <ComplaintForm defaultName={user?.name ?? ""} defaultPhone={user?.phone ?? ""} />
      </div>
    </section>
  );
}
