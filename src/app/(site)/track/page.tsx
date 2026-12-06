import type { Metadata } from "next";
import Link from "next/link";
import { reorderRequestAction } from "@/app/actions/features";
import {
  acceptQuoteAction,
  updateCustomerRequestStatusAction,
} from "@/app/actions/public";
import { Icon } from "@/components/icons";
import { JobReviewForm } from "@/components/job-review-form";
import { QuoteCompare } from "@/components/quote-compare";
import {
  DigitalWarrantyCertificate,
  OrderQuickActionsPanel,
} from "@/components/warranty-certificate";
import { getRequestByTracking } from "@/lib/safe-data";
import { getCurrentUser } from "@/lib/auth";
import { REQUEST_STATUS_MAP } from "@/lib/design";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "متابعة طلب الخدمة وشهادة الضمان",
  description:
    "تابع حالة طلبك، قارن عروض الأسعار من الحرفيين، تواصل مع الحرفي، وحمّل شهادة الضمان الرقمية.",
};

export default async function TrackRequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code.trim() : "";
  const phone = typeof sp.phone === "string" ? sp.phone.trim() : "";

  const [request, user] = await Promise.all([
    code && phone ? getRequestByTracking(code, phone) : Promise.resolve(null),
    getCurrentUser(),
  ]);
  const viewer = user;
  const statusInfo = request
    ? (REQUEST_STATUS_MAP[request.status] ?? REQUEST_STATUS_MAP.open)
    : null;
  const acceptedQuote = request?.quotes.find(
    (q) => q.quote.id === request.acceptedQuoteId,
  );
  const topQuote = acceptedQuote ?? request?.quotes[0];
  const minQuotePrice = request?.quotes.length
    ? Math.min(...request.quotes.map((q) => q.quote.price))
    : undefined;

  return (
    <section className="shell py-14">
      <div className="mx-auto max-w-3xl">
        <h1 className="mt-3 text-4xl">تابع حالة طلبك وعروض الأسعار</h1>
        <p className="mt-2 text-ink-2">
          ادخل كود المتابعة ورقم الموبايل عشان تشوف العروض وتختار الحرفي أو
          تحمّل شهادة الضمان الرقمية بعد التنفيذ.
        </p>

        <form
          method="get"
          className="card mt-6 grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto]"
        >
          <input
            name="code"
            defaultValue={code}
            className="input"
            placeholder="كود الطلب (مثال: HRF-1042)"
            dir="ltr"
            required
          />
          <input
            name="phone"
            defaultValue={phone}
            className="input"
            placeholder="رقم الموبايل"
            dir="ltr"
            required
          />
          <button type="submit" className="btn btn-primary">
            <Icon name="search" className="size-4" />
            عرض الطلب
          </button>
        </form>

        {code && phone && !request ? (
          <div className="card mt-8 p-8 text-center">
            <Icon name="search" className="mx-auto size-8 text-ink/30" />
            <p className="mt-3 font-display text-xl">
              ملقيناش طلب بالكود والرقم ده
            </p>
            <p className="mt-1 text-sm text-ink-3">
              تأكد من كتابة الكود (مثل HRF-1042) ورقم الموبايل صح.
            </p>
          </div>
        ) : null}

        {request ? (
          <div className="mt-8 space-y-6">
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="chip font-bold" dir="ltr">
                  {request.trackingCode}
                </span>
                <span className={`chip ${statusInfo?.tone}`}>
                  {statusInfo?.label}
                </span>
              </div>
              <h2 className="mt-3 text-2xl">{request.title}</h2>
              <p className="mt-2 text-sm leading-7 text-ink-2">
                {request.description}
              </p>
              <p className="mt-3 text-xs text-ink-3">
                {request.craft} • {request.city}{" "}
                {request.area ? `— ${request.area}` : ""} •{" "}
                {formatDate(request.createdAt)}
                {request.isUrgent ? " • عاجل" : ""}
                {request.isGroup
                  ? ` • طلب جماعي (${request.groupCount} وحدات)`
                  : ""}
              </p>

              {/* status timeline */}
              <ol className="mt-4 flex flex-wrap items-center gap-2 text-micro font-semibold">
                {["open", "quoted", "accepted", "in_progress", "completed"].map(
                  (step, i, arr) => {
                    const order = [
                      "open",
                      "quoted",
                      "accepted",
                      "in_progress",
                      "completed",
                    ];
                    const reached =
                      order.indexOf(request.status) >= i &&
                      request.status !== "cancelled";
                    return (
                      <li key={step} className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 ${
                            reached
                              ? "bg-ink text-sand"
                              : "bg-sand-2 text-ink-3"
                          }`}
                        >
                          {REQUEST_STATUS_MAP[step].label}
                        </span>
                        {i < arr.length - 1 ? (
                          <Icon
                            name="arrowLeft"
                            className="size-3 text-ink/30"
                          />
                        ) : null}
                      </li>
                    );
                  },
                )}
              </ol>

              {request.bookingAt ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-olive/10 px-4 py-1.5 text-xs font-bold text-olive">
                  <Icon name="calendar" className="size-4" />
                  موعد الزيارة المحجوز:{" "}
                  <span dir="ltr">{request.bookingAt}</span>
                </p>
              ) : null}

              {request.attachments.length ? (
                <div className="mt-4 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {request.attachments.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={src}
                        alt=""
                        className="size-20 rounded-xl border border-ink/10 object-cover"
                      />
                    ))}
                  </div>
                  <p className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-teal/10 px-3 py-1 text-micro font-semibold text-teal">
                    <Icon name="lock" className="size-3.5" />
                    حماية الخصوصية: صور المشكلة تُحذف تلقائياً من السيرفر بعد
                    انتهاء صلاحيتها
                  </p>
                </div>
              ) : null}

              {["accepted", "in_progress"].includes(request.status) ? (
                <form
                  action={updateCustomerRequestStatusAction}
                  className="mt-5 flex flex-wrap gap-2 border-t border-ink/10 pt-4"
                >
                  <input type="hidden" name="requestId" value={request.id} />
                  <input
                    type="hidden"
                    name="trackingCode"
                    value={request.trackingCode}
                  />
                  <input
                    type="hidden"
                    name="phone"
                    value={request.customerPhone}
                  />
                  {request.status === "accepted" ? (
                    <button
                      type="submit"
                      name="status"
                      value="in_progress"
                      className="btn btn-outline px-4 py-2 text-xs"
                    >
                      بدء التنفيذ
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    name="status"
                    value="completed"
                    className="btn btn-clay px-4 py-2 text-xs"
                  >
                    <Icon name="check" className="size-4" />
                    تأكيد انتهاء الخدمة وإصدار الضمان
                  </button>
                </form>
              ) : null}

              {request.status === "completed" &&
              !request.reviewed &&
              !viewer ? (
                <Link href="/login" className="btn btn-outline">
                  سجّل الدخول لتقييم الخدمة
                </Link>
              ) : null}
              {request.status === "completed" &&
              !request.reviewed &&
              acceptedQuote &&
              viewer &&
              viewer.id === request.customerUserId ? (
                <JobReviewForm
                  requestId={request.id}
                  craftsmanId={acceptedQuote.quote.craftsmanId}
                  craftsmanName={acceptedQuote.craftsmanName}
                  defaultName={
                    user?.role === "customer" ? user.name : request.customerName
                  }
                  canReview={user?.role === "customer"}
                  returnTo={`/track?code=${encodeURIComponent(request.trackingCode)}&phone=${encodeURIComponent(request.customerPhone)}#review-${request.id}`}
                />
              ) : null}
            </div>

            {/* Digital Warranty Certificate */}
            {topQuote ? (
              <DigitalWarrantyCertificate
                data={{
                  trackingCode: request.trackingCode,
                  customerName: request.customerName,
                  craftsmanName: topQuote.craftsmanName,
                  craftsmanPhone: topQuote.craftsmanPhone,
                  craft: request.craft,
                  title: request.title,
                  price: topQuote.quote.price,
                  completedDate: formatDate(request.createdAt),
                  warrantyMonths: 6,
                }}
              />
            ) : null}

            {/* Quick Order Notes & WhatsApp Share */}
            <OrderQuickActionsPanel
              trackingCode={request.trackingCode}
              title={request.title}
              craft={request.craft}
              city={request.city}
              quotesCount={request.quotes.length}
              bestPrice={minQuotePrice}
              craftsmanPhone={topQuote?.craftsmanPhone}
              craftsmanName={topQuote?.craftsmanName}
            />

            <div>
              <h3 className="text-xl">
                عروض الأسعار المقدمة ({request.quotes.length})
              </h3>
              <QuoteCompare quotes={request.quotes} />
              {request.status === "completed" ? (
                <form action={reorderRequestAction} className="mt-4">
                  <input type="hidden" name="requestId" value={request.id} />
                  <input
                    type="hidden"
                    name="trackingCode"
                    value={request.trackingCode}
                  />
                  <input
                    type="hidden"
                    name="phone"
                    value={request.customerPhone}
                  />
                  <button
                    type="submit"
                    className="btn btn-outline px-4 py-2 text-xs"
                  >
                    <Icon name="arrowRight" className="size-4" />
                    إعادة طلب نفس الخدمة
                  </button>
                </form>
              ) : null}
              <div className="mt-4 space-y-3">
                {request.quotes.map((q) => (
                  <div
                    key={q.quote.id}
                    className={`card p-5 ${q.quote.status === "accepted" ? "border-olive bg-olive/5" : ""}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="size-11 overflow-hidden rounded-xl border border-ink/10 bg-sand-2">
                          {q.craftsmanAvatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={q.craftsmanAvatar}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div>
                          <Link
                            href={`/craftsmen/${q.craftsmanSlug}`}
                            className="flex items-center gap-1 font-semibold hover:text-clay"
                          >
                            {q.craftsmanName}
                            {q.craftsmanVerified ? (
                              <Icon
                                name="shield"
                                className="size-3.5 text-clay"
                              />
                            ) : null}
                          </Link>
                          <p className="text-xs text-ink-3">
                            {(q.craftsmanRating / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled /> • خبرة{" "}
                            {q.craftsmanYears} سنة
                          </p>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="font-display text-2xl text-clay">
                          {q.quote.price.toLocaleString("ar-EG-u-nu-latn")} ج.م
                        </p>
                        <p className="text-xs text-ink-3">
                          المدة: {q.quote.duration || "حسب الاتفاق"} •{" "}
                          {q.quote.includesMaterials
                            ? "شامل الخامات"
                            : "مصنعية فقط"}
                        </p>
                      </div>
                    </div>
                    {q.quote.notes ? (
                      <p className="mt-3 text-sm text-ink-2">{q.quote.notes}</p>
                    ) : null}

                    {["open", "quoted"].includes(request.status) &&
                    q.quote.status === "pending" ? (
                      <form
                        action={acceptQuoteAction}
                        className="mt-4 flex flex-wrap items-end gap-2"
                      >
                        <input
                          type="hidden"
                          name="quoteId"
                          value={q.quote.id}
                        />
                        <input
                          type="hidden"
                          name="requestId"
                          value={request.id}
                        />
                        <input
                          type="hidden"
                          name="trackingCode"
                          value={request.trackingCode}
                        />
                        <input
                          type="hidden"
                          name="phone"
                          value={request.customerPhone}
                        />
                        <div>
                          <label className="label">يوم الزيارة (اختياري)</label>
                          <input
                            type="date"
                            name="bookingDay"
                            className="input"
                          />
                        </div>
                        <div>
                          <label className="label">الساعة</label>
                          <input
                            type="time"
                            name="bookingTime"
                            className="input"
                            defaultValue="10:00"
                          />
                        </div>
                        <button
                          type="submit"
                          className="btn btn-primary px-4 py-2 text-xs"
                        >
                          <Icon name="check" className="size-4" />
                          قبول العرض وحجز الموعد
                        </button>
                      </form>
                    ) : q.quote.status === "accepted" ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold text-olive">
                        <span className="inline-flex items-center gap-1"><Icon name="check" className="inline size-3.5" /> تم اختيار هذا العرض</span>
                        <a
                          href={`tel:${q.craftsmanPhone}`}
                          dir="ltr"
                          className="underline"
                        >
                          {q.craftsmanPhone}
                        </a>
                      </div>
                    ) : null}
                  </div>
                ))}
                {!request.quotes.length ? (
                  <p className="card p-6 text-center text-sm text-ink-3">
                    لسه موصلتش عروض أسعار، أول ما حرفي يبعتلك عرض هيظهر هنا.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
