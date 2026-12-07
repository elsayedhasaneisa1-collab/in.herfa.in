import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { ConfirmAction } from "@/components/confirm-action";
import { reorderRequestAction } from "@/app/actions/features";
import {
  acceptQuoteAction,
  markNotificationsReadAction,
  updateCustomerRequestStatusAction,
} from "@/app/actions/public";
import { CraftsmanCard } from "@/components/craftsman-card";
import { PasswordForm } from "@/components/dashboard/password-form";
import { revokeOtherSessionsAction } from "@/app/actions/payments";
import { logoutEverywhereFromAccountAction } from "@/app/actions/auth";
import { Icon } from "@/components/icons";
import { JobReviewForm } from "@/components/job-review-form";
import { QuoteCompare } from "@/components/quote-compare";
import { getCurrentUser } from "@/lib/auth";
import {
  getCustomerDirectLeads,
  getCustomerRequests,
  getSavedCraftsmen,
  getServiceHistory,
  getUserNotifications,
} from "@/lib/data";
import { REQUEST_STATUS_MAP } from "@/lib/design";
import { formatDate, timeAgo } from "@/lib/utils";

export default async function CustomerAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "customer") redirect("/dashboard");

  const [requests, directLeads, saved, notifications, history] = await Promise.all([
    getCustomerRequests(user.id, user.phone),
    getCustomerDirectLeads(user.id, user.phone),
    getSavedCraftsmen(user.id),
    getUserNotifications(user.id, 15),
    getServiceHistory(user.id, user.phone),
  ]);

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <section className="shell py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mt-3 text-4xl">أهلاً {user.name}</h1>
          <p className="mt-2 text-ink-2">
            تابع طلباتك وعروض الأسعار الواردة، المفضلة، والإشعارات من مكان واحد.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/requests" className="btn btn-clay text-sm">
            <Icon name="plus" className="size-4" />
            طلب خدمة جديد
          </Link>
          <span><ConfirmAction action={logoutAction} label="تسجيل الخروج" icon="lock" tone="neutral" triggerClassName="btn btn-outline text-sm" title="تسجيل الخروج من حسابك؟" description="هتحتاج تكتب الإيميل وكلمة السر تاني عشان ترجع لطلباتك وإشعاراتك." confirmLabel="خروج" cancelLabel="فضل جوه" /></span>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        {[
          { icon: "megaphone", label: "طلبات عروض الأسعار", value: requests.length },
          { icon: "chat", label: "طلبات مباشرة", value: directLeads.length },
          { icon: "heart", label: "في المفضلة", value: saved.length },
          { icon: "bell", label: "إشعارات غير مقروءة", value: unread },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <Icon name={k.icon} className="size-5 text-clay" />
            <p className="stat-num mt-3 text-3xl">{k.value}</p>
            <p className="text-xs text-ink-3">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_0.9fr]">
        {/* Requests + Quotes */}
        <div className="space-y-6">
          <h2 className="text-2xl">طلباتي وعروض الأسعار</h2>

          {requests.map((req) => {
            const st = REQUEST_STATUS_MAP[req.status] ?? REQUEST_STATUS_MAP.open;
            const acceptedQuote = req.quotes.find((q) => q.quote.id === req.acceptedQuoteId);

            return (
              <div id={`request-${req.id}`} key={req.id} className="card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="chip font-bold" dir="ltr">
                    {req.trackingCode}
                  </span>
                  <span className={`chip ${st.tone}`}>{st.label}</span>
                </div>
                <h3 className="mt-3 text-xl">{req.title}</h3>
                <p className="mt-1 text-sm text-ink-2">{req.description}</p>
                <p className="mt-2 text-xs text-ink-3">
                  {req.craft} • {req.city} {req.area ? `— ${req.area}` : ""} • {formatDate(req.createdAt)}
                  {req.isUrgent ? " • عاجل" : ""}
                  {req.isGroup ? ` • جماعي (${req.groupCount})` : ""}
                </p>
                {req.bookingAt ? (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-olive/10 px-3 py-1 text-micro font-bold text-olive">
                    <Icon name="calendar" className="size-3.5" />
                    موعد الزيارة: <span dir="ltr">{req.bookingAt}</span>
                  </p>
                ) : null}

                {req.attachments.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {req.attachments.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={src} alt="" className="size-16 rounded-xl object-cover" />
                    ))}
                  </div>
                ) : null}

                {/* Quotes List */}
                <div className="mt-5 space-y-3 border-t border-ink/10 pt-4">
                  <p className="text-xs font-bold text-ink-3">
                    عروض الأسعار المستلمة ({req.quotes.length})
                  </p>
                  <QuoteCompare quotes={req.quotes} />
                  {req.quotes.map((q) => (
                    <div
                      key={q.quote.id}
                      className={`rounded-2xl border p-4 ${
                        q.quote.status === "accepted"
                          ? "border-olive bg-olive/5"
                          : "border-ink/10 bg-sand-2"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link
                            href={`/craftsmen/${q.craftsmanSlug}`}
                            className="font-semibold hover:text-clay"
                          >
                            {q.craftsmanName}
                          </Link>
                          <p className="text-xs text-ink-3">
                            {(q.craftsmanRating / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled /> • خبرة {q.craftsmanYears} سنة •{" "}
                            {q.quote.duration || "حسب الاتفاق"}
                          </p>
                        </div>
                        <span className="font-display text-xl text-clay">
                          {q.quote.price.toLocaleString("ar-EG-u-nu-latn")} ج.م
                        </span>
                      </div>
                      {q.quote.notes ? <p className="mt-2 text-xs text-ink-2">{q.quote.notes}</p> : null}

                      {["open", "quoted"].includes(req.status) && q.quote.status === "pending" ? (
                        <form action={acceptQuoteAction} className="mt-3 flex flex-wrap items-end gap-2">
                          <input type="hidden" name="quoteId" value={q.quote.id} />
                          <input type="hidden" name="requestId" value={req.id} />
                          <div>
                            <label className="label">يوم الزيارة</label>
                            <input type="date" name="bookingDay" className="input" />
                          </div>
                          <div>
                            <label className="label">الساعة</label>
                            <input type="time" name="bookingTime" className="input" defaultValue="10:00" />
                          </div>
                          <button type="submit" className="btn btn-primary px-4 py-2 text-xs">
                            قبول العرض وحجز الموعد
                          </button>
                        </form>
                      ) : q.quote.status === "accepted" ? (
                        <p className="mt-2 text-xs font-bold text-olive">
                          <Icon name="check" className="inline size-3.5" /> تم اختيار هذا العرض — موبايل الحرفي:{" "}
                          <a href={`tel:${q.craftsmanPhone}`} dir="ltr" className="underline">
                            {q.craftsmanPhone}
                          </a>
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {!req.quotes.length ? (
                    <p className="text-xs text-ink-3">بانتظار عروض الحرفيين…</p>
                  ) : null}
                </div>

                {/* Status controls */}
                {["accepted", "in_progress"].includes(req.status) ? (
                  <form action={updateCustomerRequestStatusAction} className="mt-4 flex flex-wrap gap-2">
                    <input type="hidden" name="requestId" value={req.id} />
                    {req.status === "accepted" ? (
                      <button type="submit" name="status" value="in_progress" className="btn btn-outline px-4 py-2 text-xs">
                        جاري التنفيذ
                      </button>
                    ) : null}
                    <button type="submit" name="status" value="completed" className="btn btn-clay px-4 py-2 text-xs">
                      <Icon name="check" className="size-4" />
                      تم انتهاء الخدمة
                    </button>
                  </form>
                ) : null}

                {req.status === "completed" && !req.reviewed && acceptedQuote ? (
                  <JobReviewForm
                    requestId={req.id}
                    craftsmanId={acceptedQuote.quote.craftsmanId}
                    craftsmanName={acceptedQuote.craftsmanName}
                    defaultName={user.name}
                    canReview={user.role === "customer"}
                    returnTo={`/account#request-${req.id}`}
                  />
                ) : null}
              </div>
            );
          })}

          {!requests.length ? (
            <div className="card p-8 text-center">
              <p className="text-ink-2">معندكش طلبات عروض أسعار لسه.</p>
              <Link href="/requests" className="btn btn-clay mt-4 text-sm">
                انشر أول طلب دلوقتي
              </Link>
            </div>
          ) : null}
        </div>

        {/* Notifications + Direct Leads */}
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl">الإشعارات</h2>
              {unread > 0 ? (
                <form action={markNotificationsReadAction}>
                  <button type="submit" className="text-xs font-semibold text-clay">
                    تحديد الكل كمقروء
                  </button>
                </form>
              ) : null}
            </div>
            <ul className="mt-4 space-y-2">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`rounded-xl border p-3 text-sm ${
                    n.isRead ? "border-ink/10 bg-sand-2/50" : "border-clay/30 bg-clay/5"
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  {n.body ? <p className="mt-1 text-xs text-ink-2">{n.body}</p> : null}
                  <p className="mt-1 text-micro text-ink-3">{timeAgo(n.createdAt)}</p>
                </li>
              ))}
              {!notifications.length ? <li className="text-sm text-ink-3">مفيش إشعارات.</li> : null}
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="text-xl">طلباتك المباشرة للحرفيين</h2>
            <ul className="mt-4 space-y-3">
              {directLeads.map((row) => (
                <li key={row.lead.id} className="rounded-xl bg-sand-2 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <Link href={`/craftsmen/${row.craftsmanSlug}`} className="font-semibold hover:text-clay">
                      {row.craftsmanName}
                    </Link>
                    <span className="chip text-micro">
                      {row.lead.status === "new"
                        ? "جديد"
                        : row.lead.status === "contacted"
                          ? "تم التواصل"
                          : "مكتمل"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-3">{row.craft} • {row.lead.message}</p>
                </li>
              ))}
              {!directLeads.length ? <li className="text-sm text-ink-3">مفيش طلبات مباشرة.</li> : null}
            </ul>
          </div>
        </div>
      </div>

      {/* Service history + reorder */}
      <div className="mt-12">
        <h2 className="text-2xl">سجل الخدمات السابقة ({history.length})</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {history.map((h) => (
            <div key={h.id} className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="chip text-micro" dir="ltr">
                  {h.trackingCode}
                </span>
                <span className={`chip text-micro ${REQUEST_STATUS_MAP[h.status]?.tone ?? ""}`}>
                  {REQUEST_STATUS_MAP[h.status]?.label}
                </span>
              </div>
              <p className="mt-3 font-semibold">{h.title}</p>
              <p className="mt-1 text-xs text-ink-3">
                {h.craft} • {h.city} • {formatDate(h.createdAt)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <form action={reorderRequestAction}>
                  <input type="hidden" name="requestId" value={h.id} />
                  <button type="submit" className="btn btn-clay px-4 py-2 text-xs">
                    <Icon name="arrowRight" className="size-4" />
                    إعادة الطلب
                  </button>
                </form>
                <Link href={`/track?code=${h.trackingCode}&phone=${encodeURIComponent(h.customerPhone)}`} className="btn btn-outline px-4 py-2 text-xs">
                  التفاصيل والتقييم
                </Link>
              </div>
            </div>
          ))}
          {!history.length ? (
            <p className="card p-8 text-center text-ink-3 sm:col-span-2">
              لسه مفيش خدمات مكتملة في سجلك.
            </p>
          ) : null}
        </div>
      </div>

      {/* Account security */}
      <div className="mt-12 grid gap-4 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl">أمان الحساب</h2>
          <p className="mt-1 text-xs text-ink-3">غيّر كلمة السر أو اقفل الجلسات المفتوحة على أجهزة تانية.</p>
          <div className="mt-4">
            <PasswordForm />
          </div>
        </section>
        <section className="card p-6">
          <h2 className="text-xl">الأجهزة المسجَّلة</h2>
          <p className="mt-1 text-xs text-ink-3">
            تسجيل الخروج من الأجهزة الأخرى لا يؤثر على الجلسة الحالية.
          </p>
          <div className="mt-4 grid gap-2">
            <ConfirmAction
              action={revokeOtherSessionsAction}
              title="تسجيل الخروج من كل الأجهزة التانية؟"
              description="الجهاز ده هيفضل داخل، وأي جهاز تاني هيخرج فوراً."
              confirmLabel="خروج من الأجهزة التانية"
              label="خروج من الأجهزة الأخرى"
              icon="logout"
              tone="neutral"
              busyLabel="جاري تسجيل الخروج من الأجهزة…"
              triggerClassName="btn btn-outline w-full justify-center text-sm"
            />
            <ConfirmAction
              action={logoutEverywhereFromAccountAction}
              title="تسجيل الخروج من كل الأجهزة؟"
              description="هتخرج من الجهاز ده كمان وكل الأجهزة التانية."
              confirmLabel="خروج من الكل"
              label="خروج من كل الأجهزة"
              icon="logout"
              busyLabel="جاري تسجيل الخروج…"
              triggerClassName="btn btn-ghost w-full justify-center text-sm text-clay"
            />
          </div>
        </section>
      </div>

      {/* Favorites */}
      {saved.length ? (
        <div className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl">المفضلة ({saved.length})</h2>
            <Link
              href={`/compare?slugs=${saved.slice(0, 4).map((c) => encodeURIComponent(c.slug)).join(",")}`}
              className="btn btn-outline text-xs"
            >
              قارن المفضلين
            </Link>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((c) => (
              <CraftsmanCard key={c.id} craftsman={c} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
