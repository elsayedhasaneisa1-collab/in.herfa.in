import Link from "next/link";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, jobSeekers, plans } from "@/db/schema";
import { ConfirmAction } from "@/components/confirm-action";
import { Icon } from "@/components/icons";
import { ImageUploader } from "@/components/image-uploader";
import { LocationFields } from "@/components/location-fields";
import { PhotoStrip } from "@/components/photo-viewer";
import {
  MarketPublishForm,
  CraftsmanRequestForm,
  JobSeekerForm,
  ComplaintBoard,
  DiscountCodeBoard,
} from "@/components/dashboard/market-forms";
import {
  adminComplaints,
  adminJobSeekers,
  adminProducts,
  listCraftsmanRequests,
  listDiscountCodes,
  listProductOrders,
  listSellerProducts,
  openCraftsmanRequestsCount,
} from "@/lib/market";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission, workspaceCraftsmanId } from "@/lib/guard";
import { CRAFTS } from "@/lib/design";
import { getSettings } from "@/lib/settings";
import { formatDate, timeAgo } from "@/lib/utils";
import { deleteCraftsmanRequestAction, removeJobSeekerAction } from "@/app/actions/market";

const STATUS_LABEL: Record<string, string> = {
  active: "منشور",
  pending: "تحت المراجعة",
  hidden: "مخفي بقرار الإدارة",
  sold: "تم البيع",
};

/* ------------------------------------------------------------------ */
/* Seller: my products                                                  */
/* ------------------------------------------------------------------ */

export async function ProductsSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [mine, settings] = await Promise.all([listSellerProducts(user.id, 60), getSettings()]);
  const orders = await Promise.all(mine.slice(0, 12).map((item) => listProductOrders(item.id, 10)));

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">منتجاتي في السوق</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          انشر منتج للبيع بصور من هاتفك. الحد الأقصى للصور في المنتج الواحد{" "}
          <span className="tabular-nums">{settings.productMaxImages}</span>، ونسبة المنصة من كل عملية شراء{" "}
          <span className="tabular-nums">{settings.productProfitPct}%</span>.
        </p>
      </div>

      <MarketPublishForm maxImages={settings.productMaxImages} />

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">منتجاتي</h2>
          <span className="chip text-micro tabular-nums">{mine.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {mine.map((product, index) => (
            <li key={product.id} className="min-w-0 space-y-3 p-4">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <Link href={`/products/${product.id}`} className="hover:text-clay">
                      {product.title}
                    </Link>
                    <span className="chip text-micro">{STATUS_LABEL[product.status] ?? product.status}</span>
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink-3 tabular-nums">
                    <span>{product.price > 0 ? `${product.price.toLocaleString("ar-EG-u-nu-latn")} ج.م` : "حسب الاتفاق"}</span>
                    <span>{product.likes} إعجاب</span>
                    <span>{product.dislikes} غير مناسب</span>
                    <span>{product.commentsCount} تعليق</span>
                    <span>{timeAgo(product.createdAt)}</span>
                  </p>
                  {product.city ? (
                    <p className="mt-1 text-micro text-ink-3">
                      {product.city}
                      {product.area ? ` — ${product.area}` : ""}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link href={`/products/${product.id}`} className="btn btn-outline px-3 py-2 text-micro">
                    <Icon name="eye" className="size-3.5" />
                    معاينة
                  </Link>
                  <MarketPublishForm
                    maxImages={settings.productMaxImages}
                    compact
                    product={{
                      id: product.id,
                      title: product.title,
                      description: product.description,
                      price: product.price,
                      city: product.city,
                      area: product.area,
                    }}
                  />
                </div>
              </div>

              {Array.isArray(product.images) && product.images.length ? (
                <PhotoStrip photos={product.images} title={product.title} thumb="sm" className="mt-0" />
              ) : null}

              {orders[index]?.length ? (
                <div className="rounded-xl border border-ink/10 p-3">
                  <p className="text-micro font-bold text-ink-2">طلبات الشراء ({orders[index].length})</p>
                  <ul className="mt-2 space-y-2 text-micro text-ink-2">
                    {orders[index].map((order) => (
                      <li key={order.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 truncate">
                          {order.buyerName} • <span dir="ltr">{order.buyerPhone}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {order.price.toLocaleString("ar-EG-u-nu-latn")} ج.م • صافيك{" "}
                          {order.sellerNet.toLocaleString("ar-EG-u-nu-latn")} ج.م • {timeAgo(order.createdAt)}
                        </span>
                        {order.note ? <span className="w-full truncate text-ink-3">{order.note}</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
          ))}
          {!mine.length ? (
            <li className="p-8 text-center text-sm text-ink-3">
              لسه مانشرتش منتجات — ابدأ من الفورم اللي فوق.
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Craftsman → craftsman requests                                       */
/* ------------------------------------------------------------------ */

export async function CraftsmanRequestsSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) {
    return (
      <div className="card space-y-2 p-8 text-center">
        <h1 className="text-2xl">الطلبات دي للحرفيين أصحاب الورش</h1>
        <p className="text-sm leading-7 text-ink-2">
          فعّل ملفك الحرفي الأول من «ملفي»، وبعدها تقدر تطلب حرفي تاني أو خامة بمواصفات أو كطلب عام.
        </p>
      </div>
    );
  }

  const [mine, open, openCount] = await Promise.all([
    listCraftsmanRequests({ craftsmanId, limit: 30 }),
    listCraftsmanRequests({ openOnly: true, limit: 30 }),
    openCraftsmanRequestsCount(craftsmanId),
  ]);

  const allowedOpen = await allowedRequestsFor(craftsmanId);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">طلباتي لحرفيين تانيين</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          اطلب حرفي أو خامة — بمواصفات تفصيلية أو كطلب عام. باقتك بتسمح بـ{" "}
          <span className="tabular-nums">{allowedOpen}</span> طلب مفتوح في نفس الوقت، وعندك{" "}
          <span className="tabular-nums">{openCount}</span> دلوقتي.
        </p>
      </div>

      <CraftsmanRequestForm allowedOpen={allowedOpen} openCount={openCount} />

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">طلباتي</h2>
          <span className="chip text-micro tabular-nums">{mine.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {mine.map(({ request }) => (
            <li key={request.id} className="flex min-w-0 flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{request.title}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink-3">
                  {request.craft ? <span>{request.craft}</span> : null}
                  {request.city ? <span>{request.city}{request.area ? ` — ${request.area}` : ""}</span> : null}
                  {request.budgetMax > 0 ? (
                    <span className="tabular-nums">
                      {request.budgetMin}–{request.budgetMax} ج.م
                    </span>
                  ) : null}
                  <span>{request.status === "open" ? "مفتوح" : "مقفل"}</span>
                  <span>{timeAgo(request.createdAt)}</span>
                </p>
                <p className="mt-2 text-sm leading-7 text-ink-2">
                  {request.specs ? request.specs : <span className="text-ink-3">طلب عام بدون مواصفات محددة.</span>}
                </p>
              </div>
              <ConfirmAction
                action={deleteCraftsmanRequestAction}
                fields={[{ name: "id", value: request.id }]}
                label="حذف الطلب"
                icon="close"
                tone="danger"
                triggerClassName="btn btn-ghost shrink-0 px-3 py-2 text-micro text-clay"
                title="حذف الطلب ده؟"
                description="الطلب هيتشال من السوق ومش هيشوفه أي حرفي تاني."
                confirmLabel="حذف"
              />
            </li>
          ))}
          {!mine.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش طلبات لسه.</li> : null}
        </ul>
      </section>

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">طلبات حرفيين تانيين (مفتوحة)</h2>
          <span className="chip text-micro tabular-nums">{open.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {open.map(({ request, posterName, posterSlug }) => (
            <li key={request.id} className="min-w-0 p-4">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {request.title}
                {posterSlug ? (
                  <Link href={`/craftsmen/${posterSlug}`} className="chip text-micro hover:border-clay">
                    {posterName}
                  </Link>
                ) : null}
              </p>
              <p className="mt-1 text-micro text-ink-3">
                {request.craft ? `${request.craft} • ` : ""}
                {request.city ? `${request.city}${request.area ? ` — ${request.area}` : ""} • ` : ""}
                {timeAgo(request.createdAt)}
              </p>
              <p className="mt-2 text-sm leading-7 text-ink-2">
                {request.specs || <span className="text-ink-3">طلب عام — كلّم صاحب الطلب للتفاصيل.</span>}
              </p>
            </li>
          ))}
          {!open.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش طلبات مفتوحة دلوقتي.</li> : null}
        </ul>
      </section>
    </div>
  );
}

/** The plan sets how many open craftsman-requests are allowed (owner-controlled). */
async function allowedRequestsFor(craftsmanId: number) {
  const [row] = await db
    .select({ max: sql<number>`coalesce(${plans.maxCraftsmanRequests}, 3)::int` })
    .from(craftsmen)
    .leftJoin(plans, eq(plans.id, craftsmen.planId))
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  return Math.max(0, Number(row?.max ?? 3));
}

/* ------------------------------------------------------------------ */
/* Job seeker card (حرفي أو شاب بيدور على شغل)                           */
/* ------------------------------------------------------------------ */

export async function JobsSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [mine] = await db.select().from(jobSeekers).where(eq(jobSeekers.userId, user.id)).limit(1);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">بطاقتي في قائمة الباحثين عن عمل</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          بياناتك بتظهر في صفحة «باحثون عن عمل» العامة عشان أصحاب الورش والشركات يتواصلوا معاك.
          تقدر تعدّلها أو تحذفها في أي وقت.
        </p>
      </div>

      <JobSeekerForm existing={mine ?? null} defaultName={user.name} defaultPhone={user.phone} />

      {mine ? (
        <section className="card min-w-0 p-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">
                {mine.name} {mine.craft ? `• ${mine.craft}` : ""}
              </p>
              <p className="mt-1 text-micro text-ink-3">
                {mine.city ? `${mine.city}${mine.area ? ` — ${mine.area}` : ""} • ` : ""}
                {mine.experienceYears > 0 ? `خبرة ${mine.experienceYears} سنة • ` : ""}
                {formatDate(mine.createdAt)}
              </p>
              {mine.note ? <p className="mt-2 text-sm leading-7 text-ink-2">{mine.note}</p> : null}
            </div>
            <ConfirmAction
              action={removeJobSeekerAction}
              fields={[{ name: "id", value: mine.id }]}
              label="حذف بطاقتي"
              icon="close"
              tone="danger"
              triggerClassName="btn btn-ghost shrink-0 px-3 py-2 text-micro text-clay"
              title="حذف بطاقتك من القائمة؟"
              description="مش هتظهر تاني لأصحاب الورش، وتقدر تنشرها من جديد في أي وقت."
              confirmLabel="حذف"
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Team: product moderation                                             */
/* ------------------------------------------------------------------ */

export async function MarketModerationSection() {
  const access = await requirePermission("market.manage");
  void access;
  const [rows, settings] = await Promise.all([adminProducts(100), getSettings()]);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">إدارة سوق المنتجات</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          نسبة ربح المنصة الحالية <span className="tabular-nums">{settings.productProfitPct}%</span> والحد الأقصى
          لصور المنتج <span className="tabular-nums">{settings.productMaxImages}</span> — الاتنين بيتغيروا من
          «إعدادات المنصة». من هنا تخفي أو تحذف أي منتج مخالف.
        </p>
      </div>

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">كل المنتجات</h2>
          <span className="chip text-micro tabular-nums">{rows.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {rows.map(({ product, sellerName, sellerEmail }) => (
            <li key={product.id} className="min-w-0 space-y-3 p-4">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <Link href={`/products/${product.id}`} className="hover:text-clay">
                      {product.title}
                    </Link>
                    <span className="chip text-micro">{STATUS_LABEL[product.status] ?? product.status}</span>
                  </p>
                  <p className="mt-1 text-micro text-ink-3">
                    {sellerName} • <span dir="ltr">{sellerEmail}</span> •{" "}
                    <span className="tabular-nums">
                      {product.price > 0 ? `${product.price.toLocaleString("ar-EG-u-nu-latn")} ج.م` : "حسب الاتفاق"}
                    </span>{" "}
                    • {timeAgo(product.createdAt)}
                  </p>
                  {product.city ? (
                    <p className="text-micro text-ink-3">
                      {product.city}
                      {product.area ? ` — ${product.area}` : ""}
                    </p>
                  ) : null}
                </div>
                <HideProductButton id={product.id} hidden={product.status === "hidden"} />
              </div>
              {Array.isArray(product.images) && product.images.length ? (
                <PhotoStrip photos={product.images} title={product.title} thumb="sm" className="mt-0" />
              ) : null}
            </li>
          ))}
          {!rows.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش منتجات منشورة لسه.</li> : null}
        </ul>
      </section>
    </div>
  );
}

/** Small wrapper so the moderation screen can hide/unhide from a plain form. */
async function HideProductButton({ id, hidden }: { id: number; hidden: boolean }) {
  const { hideProductAction, deleteProductAction } = await import("@/app/actions/market");
  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <form action={hideProductAction}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className="btn btn-outline px-3 py-2 text-micro">
          <Icon name="eye" className="size-3.5" />
          {hidden ? "إرجاع المنتج" : "إخفاء المنتج"}
        </button>
      </form>
      <ConfirmAction
        action={deleteProductAction}
        fields={[{ name: "id", value: id }]}
        label="حذف نهائي"
        icon="close"
        tone="danger"
        triggerClassName="btn btn-ghost px-3 py-2 text-micro text-clay"
        title="حذف المنتج نهائياً؟"
        description="المنتج هيتحذف بكل صوره وتعليقاته وطلبات شرائه، وهيوصل البائع إشعار إن الإدارة حذفته."
        confirmLabel="حذف نهائي"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Team: complaints, suggestions and job seekers                        */
/* ------------------------------------------------------------------ */

export async function SupportSection() {
  const access = await requirePermission("support.manage");
  void access;
  const [messages, seekers] = await Promise.all([adminComplaints(100), adminJobSeekers(100)]);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">الشكاوي والاقتراحات والباحثون عن عمل</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          كل رسالة بتوصل هنا فوراً مع حالة متابعتها. تقفل الرسالة بملاحظة، أو تحذفها، أو تخفي بطاقة باحث عن عمل.
        </p>
      </div>

      <ComplaintBoard messages={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))} />

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">الباحثون عن عمل</h2>
          <span className="chip text-micro tabular-nums">{seekers.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {seekers.map((seeker) => (
            <li key={seeker.id} className="flex min-w-0 flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {seeker.name} {seeker.craft ? `• ${seeker.craft}` : ""}{" "}
                  <span className="chip text-micro">{seeker.status === "active" ? "ظاهر" : "مخفي"}</span>
                </p>
                <p className="mt-1 text-micro text-ink-3" dir="ltr">
                  {seeker.phone}
                </p>
                <p className="text-micro text-ink-3">
                  {seeker.city ? `${seeker.city}${seeker.area ? ` — ${seeker.area}` : ""} • ` : ""}
                  {seeker.experienceYears > 0 ? `خبرة ${seeker.experienceYears} سنة • ` : ""}
                  {formatDate(seeker.createdAt)}
                </p>
                {seeker.note ? <p className="mt-2 text-sm leading-7 text-ink-2">{seeker.note}</p> : null}
              </div>
              <ConfirmAction
                action={removeJobSeekerAction}
                fields={[{ name: "id", value: seeker.id }]}
                label="حذف البطاقة"
                icon="close"
                tone="danger"
                triggerClassName="btn btn-ghost shrink-0 px-3 py-2 text-micro text-clay"
                title="حذف بطاقة الباحث عن عمل؟"
                description="البطاقة هتتشال من الصفحة العامة نهائياً."
                confirmLabel="حذف"
              />
            </li>
          ))}
          {!seekers.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش مسجلين لسه.</li> : null}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Owner: discount codes                                                */
/* ------------------------------------------------------------------ */

export async function CodesSection() {
  await requirePermission("payments.manage");
  const codes = await listDiscountCodes(true);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">أكواد الخصم</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          أنشئ كود خصم بنسبة أو بمبلغ، وحدد عدد مرات الاستخدام وتاريخ الانتهاء وربطه بباقة معينة لو حابب.
          الحرفي بيكتبه في فورم الدفع. <strong className="font-semibold text-ink">الكود بيتمسح نهائياً من قاعدة
          البيانات</strong> أول ما يخلص عدد استخداماته أو يعدّي تاريخ انتهائه.
        </p>
      </div>

      <DiscountCodeBoard
        codes={codes.map(({ code, creator }) => ({
          code: code.code,
          kind: code.kind,
          value: code.value,
          maxUses: code.maxUses,
          usedCount: code.usedCount,
          planSlug: code.planSlug,
          active: code.active,
          expiresAt: code.expiresAt.toISOString(),
          createdAt: code.createdAt.toISOString(),
          creator: creator ?? "",
        }))}
      />
    </div>
  );
}

/** Owner: delete a craftsman account from the users board. */
export async function DeleteCraftsmanAccountRow({ userId, name, email }: { userId: number; name: string; email: string }) {
  const { deleteCraftsmanAccountAction } = await import("@/app/actions/market");
  return (
    <ConfirmAction
      action={deleteCraftsmanAccountAction}
      fields={[{ name: "id", value: userId }]}
      label="حذف الحساب نهائياً"
      icon="close"
      tone="danger"
      triggerClassName="btn btn-ghost px-3 py-2 text-micro text-clay"
      title={`حذف حساب ${name} نهائياً؟`}
      description={
        <>
          الحساب وكل بياناته (منتجاته، طلباته، جلساته، إشعاراته) هتتمسح نهائيًا من قاعدة البيانات.
          حسابات الملاك ماتتحذفش من هنا — دي بتتدار من Supabase SQL.
          <span className="mt-1 block text-micro text-ink-3" dir="ltr">
            {email}
          </span>
        </>
      }
      confirmLabel="حذف نهائي"
    />
  );
}
