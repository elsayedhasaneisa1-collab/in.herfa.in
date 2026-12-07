import Link from "next/link";
import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { listCraftsmanRequests } from "@/lib/market";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "طلبات الحرفيين — حِرفتي",
  description: "حرفي بيطلب حرفي تاني أو خامة: بمواصفات تفصيلية أو كطلب عام، مع محافظة وميزانية.",
};

export default async function CraftsmanRequestsPage() {
  const [user, rows] = await Promise.all([getCurrentUser(), listCraftsmanRequests({ openOnly: true, limit: 40 })]);

  return (
    <section className="shell py-10">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl">طلبات الحرفيين</h1>
          <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2">
            حرفي محتاج حرفي تاني أو خامة — بمواصفات تفصيلية أو كطلب عام. لو تقدر تنفّذ، كلّم صاحب الطلب
            من ملفه مباشرة.
          </p>
        </div>
        {user ? (
          <Link href="/dashboard/craftsman-requests" className="btn btn-clay px-4 py-2.5 text-sm">
            <Icon name="megaphone" className="size-4" />
            اطلب حرفي
          </Link>
        ) : (
          <Link href="/login?next=/dashboard/craftsman-requests" className="btn btn-outline px-4 py-2.5 text-sm">
            <Icon name="logout" className="size-4" />
            سجّل الدخول عشان تطلب
          </Link>
        )}
      </div>

      <div className="card mt-6 min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">طلبات مفتوحة</h2>
          <span className="chip text-micro tabular-nums">{rows.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {rows.map(({ request, posterName, posterSlug }) => (
            <li key={request.id} className="min-w-0 p-4 sm:p-5">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {request.title}
                    {posterSlug ? (
                      <Link href={`/craftsmen/${posterSlug}`} className="chip text-micro hover:border-clay">
                        <Icon name="idcard" className="size-3.5" />
                        {posterName}
                      </Link>
                    ) : null}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink-3">
                    {request.craft ? (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="tools" className="size-3.5 text-clay" />
                        {request.craft}
                      </span>
                    ) : null}
                    {request.city ? (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="pin" className="size-3.5 text-clay" />
                        {request.city}
                        {request.area ? ` — ${request.area}` : ""}
                      </span>
                    ) : null}
                    {request.budgetMax > 0 ? (
                      <span className="tabular-nums">
                        {request.budgetMin.toLocaleString("ar-EG-u-nu-latn")}–
                        {request.budgetMax.toLocaleString("ar-EG-u-nu-latn")} ج.م
                      </span>
                    ) : null}
                    <span>{timeAgo(request.createdAt)}</span>
                  </p>
                  <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">
                    {request.specs || (
                      <span className="text-ink-3">طلب عام — كلّم صاحب الطلب للتفاصيل والمواصفات.</span>
                    )}
                  </p>
                </div>
                {posterSlug ? (
                  <Link
                    href={`/craftsmen/${posterSlug}`}
                    className="btn btn-outline shrink-0 px-3 py-2 text-micro"
                  >
                    <Icon name="chat" className="size-3.5" />
                    كلّم صاحب الطلب
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
          {!rows.length ? (
            <li className="p-10 text-center text-sm text-ink-3">
              مفيش طلبات مفتوحة دلوقتي — اطلب أنت أول حرفي.
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  );
}
