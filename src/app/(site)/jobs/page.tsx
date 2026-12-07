import Link from "next/link";
import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { LocationFields } from "@/components/location-fields";
import { getCurrentUser } from "@/lib/auth";
import { listJobSeekers } from "@/lib/market";
import { CRAFTS } from "@/lib/design";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "باحثون عن عمل — حِرفتي",
  description: "حرفيون وشباب بيدوروا على شغل: اعرض مهارتك ومدينتك وخبرتك، وشوف مين متاح في مجالك.",
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ craft?: string; city?: string }>;
}) {
  const sp = await searchParams;
  const craft = (sp.craft ?? "").slice(0, 60);
  const city = (sp.city ?? "").slice(0, 60);
  const [user, seekers] = await Promise.all([
    getCurrentUser(),
    listJobSeekers({ craft, city, limit: 40 }),
  ]);

  return (
    <section className="shell py-10">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl">حرفي أو شاب بيدور على شغل</h1>
        <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2">
          سجّل نفسك في القائمة دي لو بتدور على شغل في أي حرفة — باسمك ومدينتك ومهارتك وسنين خبرتك.
          أصحاب الورش والشركات بيتصفحوا القائمة ويتواصلوا معاك مباشرة.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <div className="min-w-0 space-y-4">
          <form method="get" className="card grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]">
            <label className="min-w-0">
              <span className="label">الحرفة</span>
              <select name="craft" defaultValue={craft} className="input">
                <option value="">كل الحرف</option>
                {CRAFTS.map((item) => (
                  <option key={item.key} value={item.label}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className="label">المحافظة</span>
              <input name="city" defaultValue={city} maxLength={60} className="input" placeholder="مثلاً القاهرة" />
            </label>
            <div className="flex items-end">
              <button className="btn btn-primary w-full px-4 py-2.5 text-sm sm:w-auto">
                <Icon name="filter" className="size-4" />
                تصفية
              </button>
            </div>
          </form>

          <div className="card min-w-0 overflow-hidden">
            <header className="flex items-center justify-between border-b border-ink/10 p-4">
              <h2 className="text-lg font-bold">المتاحون الآن</h2>
              <span className="chip text-micro tabular-nums">{seekers.length}</span>
            </header>
            <ul className="divide-y divide-ink/10">
              {seekers.map((seeker) => (
                <li key={seeker.id} className="flex min-w-0 flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{seeker.name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink-3">
                      {seeker.craft ? (
                        <span className="inline-flex items-center gap-1">
                          <Icon name="tools" className="size-3.5 text-clay" />
                          {seeker.craft}
                        </span>
                      ) : null}
                      {seeker.city ? (
                        <span className="inline-flex items-center gap-1">
                          <Icon name="pin" className="size-3.5 text-clay" />
                          {seeker.city}
                          {seeker.area ? ` — ${seeker.area}` : ""}
                        </span>
                      ) : null}
                      {seeker.experienceYears > 0 ? (
                        <span className="tabular-nums">خبرة {seeker.experienceYears} سنة</span>
                      ) : null}
                      <span>{timeAgo(seeker.createdAt)}</span>
                    </p>
                    {seeker.note ? (
                      <p className="mt-2 text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">{seeker.note}</p>
                    ) : null}
                  </div>
                </li>
              ))}
              {!seekers.length ? (
                <li className="p-8 text-center text-sm text-ink-3">
                  مفيش مسجلين بالتصفية دي — كن أول من ينشر إنه بيدور على شغل.
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <aside className="min-w-0">
          {user ? (
            <form action="/jobs" method="get" className="card space-y-3 p-5">
              <h2 className="text-lg font-bold">سجّل نفسك في القائمة</h2>
              <p className="text-micro leading-6 text-ink-3">
                النشر من لوحة التحكم عشان بياناتك تتحفظ بحسابك وتقدر تعدّلها أو تحذفها في أي وقت.
              </p>
              <Link href="/dashboard/jobs" className="btn btn-clay w-full justify-center px-4 py-2.5 text-sm">
                <Icon name="briefcase" className="size-4" />
                انشر إني بدور على شغل
              </Link>
              <Link href="/products" className="btn btn-outline w-full justify-center px-3 py-2 text-xs">
                <Icon name="grid" className="size-4" />
                أو بيع منتج في السوق
              </Link>
            </form>
          ) : (
            <div className="card space-y-3 p-5 text-center">
              <h2 className="text-lg font-bold">سجّل الدخول عشان تنشر</h2>
              <p className="text-sm leading-7 text-ink-2">
                القائمة مرتبطة بحسابات حقيقية عشان أصحاب الورش يقدروا يتواصلوا بأمان.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/login?next=/jobs" className="btn btn-clay px-4 py-2 text-sm">
                  تسجيل الدخول
                </Link>
                <Link href="/register" className="btn btn-outline px-4 py-2 text-sm">
                  افتح حساب
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
