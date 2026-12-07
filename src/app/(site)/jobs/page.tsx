import type { Metadata } from "next";
import Link from "next/link";
import { deleteJobPostAction } from "@/app/actions/store";
import { ConfirmAction } from "@/components/confirm-action";
import { Icon } from "@/components/icons";
import { JobPostForm } from "@/components/store-forms";
import { getCurrentUser } from "@/lib/auth";
import { CRAFTS, GOVERNORATES_SEED } from "@/lib/design";
import { canAccess } from "@/lib/guard";
import { hiringQuota, listJobs } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "وظائف الحرفيين",
  description: "حرفيين بيدوروا على صنايعية جداد، وحرفيين وشباب بيدوروا على شغل.",
  alternates: { canonical: "/jobs" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function JobsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const kind = sp.kind === "seeking" ? "seeking" : "hiring";
  const city = typeof sp.city === "string" ? sp.city.slice(0, 40) : "";
  const craft = typeof sp.craft === "string" ? sp.craft.slice(0, 40) : "";
  const [user, rows] = await Promise.all([getCurrentUser(), listJobs(kind, { city, craft }).catch(() => [])]);
  const [quota, mod] = await Promise.all([user ? hiringQuota(user.id) : null, canAccess("reports.manage")]);
  const canHire = Boolean(quota?.isCraftsman && quota.used < quota.max);
  const hireNote = !quota?.isCraftsman
    ? "متاح لحسابات الحرفيين"
    : quota.max === 0
      ? "باقتك مش بتسمح بطلبات — رقّي باقتك"
      : `${quota.used.toLocaleString("ar-EG")} من ${quota.max.toLocaleString("ar-EG")} طلب مفتوح حسب باقتك`;
  const tab = (k: string, label: string) => (
    <Link href={`/jobs?kind=${k}`} aria-current={kind === k ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold ${kind === k ? "bg-ink text-sand" : "border border-ink/15 text-ink-2"}`}>{label}</Link>
  );

  return (
    <section className="shell py-10">
      <h1 className="text-4xl">وظائف الحرفيين</h1>
      <p className="mt-2 max-w-2xl leading-8 text-ink-2">حرفي محتاج صنايعي جديد؟ أو حرفي/شاب بيدوّر على شغل؟ انشر إعلانك هنا.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {tab("hiring", "مطلوب حرفيين")}
            {tab("seeking", "بيدوّروا على شغل")}
          </div>
          <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="kind" value={kind} />
            <select name="craft" defaultValue={craft} className="input" aria-label="الحرفة">
              <option value="">كل الحرف</option>
              {CRAFTS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <select name="city" defaultValue={city} className="input" aria-label="المحافظة">
              <option value="">كل المحافظات</option>
              {GOVERNORATES_SEED.map((g) => <option key={g.governorate} value={g.governorate}>{g.governorate}</option>)}
            </select>
            <button className="btn btn-primary justify-center"><Icon name="filter" className="size-4" /> تصفية</button>
          </form>
          <ul className="mt-5 space-y-3">
            {rows.map(({ post, author }) => (
              <li key={post.id} id={`job-${post.id}`} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-lg leading-snug">{post.title}</h2>
                    <p className="mt-1 text-xs text-ink-3">{[author, post.craft, post.city].filter(Boolean).join(" • ")} • {timeAgo(post.createdAt)}</p>
                  </div>
                  {user && (user.id === post.userId || mod.allowed) ? (
                    <ConfirmAction action={deleteJobPostAction} fields={[{ name: "id", value: post.id }]} title="حذف الإعلان؟" confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost px-2.5 py-1.5 text-xs text-clay" busyLabel="جاري الحذف…" />
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">{post.details || "طلب عام — تواصل للتفاصيل."}</p>
                {user ? (
                  <a href={`tel:${post.phone}`} className="btn btn-outline mt-3 px-3 py-2 text-xs"><Icon name="phone" className="size-4" /> <span dir="ltr">{post.phone}</span></a>
                ) : (
                  <Link href={`/login?next=${encodeURIComponent(`/jobs?kind=${kind}`)}`} className="mt-3 inline-block text-sm text-clay underline underline-offset-2">سجّل دخولك لعرض رقم التواصل</Link>
                )}
              </li>
            ))}
            {!rows.length ? <li className="rounded-2xl bg-sand-2 p-6 text-center text-sm text-ink-3">مفيش إعلانات في القسم ده لسه.</li> : null}
          </ul>
        </div>
        <aside className="min-w-0">
          {user ? (
            <JobPostForm canHire={canHire} hireNote={hireNote} crafts={CRAFTS.map((c) => c.key)} cities={GOVERNORATES_SEED.map((g) => g.governorate)} defaultPhone={user.phone ?? ""} defaultKind={kind} />
          ) : (
            <div className="card p-5 text-center">
              <p className="font-semibold">سجّل دخولك عشان تنشر إعلان</p>
              <Link href="/login?next=/jobs" className="btn btn-clay mt-3">تسجيل الدخول</Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
