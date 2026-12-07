import Link from "next/link";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  craftsmen,
  jobPosts,
  leads,
  payments,
  products,
  productOrders,
  quotes,
  serviceRequests,
  subscriptions,
  users,
} from "@/db/schema";
import { Icon } from "@/components/icons";
import { canAccess } from "@/lib/guard";
import { timeAgo, yearAgo } from "@/lib/utils";

/**
 * Owner monitoring board — READ ONLY.
 *
 * The platform owner does not run a workshop, so this replaces every craftsman
 * self-service screen (profile, gallery, card, direct requests, quotes, subscription,
 * publishing products, posting jobs) with an audit view of what craftsmen are doing.
 * Nothing here writes: there is no "register as a craftsman", no subscribe button and no
 * publish form, by design.
 */
export async function ActivityMonitorSection() {
  const since = yearAgo();
  const allowed = await canAccess("analytics.view");
  const canSeePayments = (await canAccess("payments.manage")).allowed;

  const [{ n: craftsmenCount } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(craftsmen);
  const [{ n: leadsCount } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(leads);
  const [{ n: quotesCount } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(quotes);
  const [{ n: requestsCount } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(serviceRequests);
  const [{ n: productsCount } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(products);
  const [{ n: jobsCount } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(jobPosts);

  const [recentLeads, recentQuotes, recentOrders, recentJobs, activeSubs] = await Promise.all([
    db
      .select({
        id: leads.id,
        name: leads.name,
        status: leads.status,
        createdAt: leads.createdAt,
        craftsman: craftsmen.name,
        craftsmanSlug: craftsmen.slug,
      })
      .from(leads)
      .innerJoin(craftsmen, eq(craftsmen.id, leads.craftsmanId))
      .orderBy(desc(leads.createdAt))
      .limit(12),
    db
      .select({
        id: quotes.id,
        price: quotes.price,
        status: quotes.status,
        createdAt: quotes.createdAt,
        craftsman: craftsmen.name,
        craftsmanSlug: craftsmen.slug,
        requestTitle: serviceRequests.title,
      })
      .from(quotes)
      .innerJoin(craftsmen, eq(craftsmen.id, quotes.craftsmanId))
      .innerJoin(serviceRequests, eq(serviceRequests.id, quotes.requestId))
      .orderBy(desc(quotes.createdAt))
      .limit(12),
    db
      .select({
        id: productOrders.id,
        quantity: productOrders.quantity,
        unitPrice: productOrders.unitPrice,
        createdAt: productOrders.createdAt,
        product: productOrders.productTitle,
        buyer: users.name,
      })
      .from(productOrders)
      .leftJoin(users, eq(users.id, productOrders.buyerId))
      .orderBy(desc(productOrders.createdAt))
      .limit(10),
    db
      .select({
        id: jobPosts.id,
        title: jobPosts.title,
        kind: jobPosts.kind,
        createdAt: jobPosts.createdAt,
        author: users.name,
      })
      .from(jobPosts)
      .innerJoin(users, eq(users.id, jobPosts.userId))
      .orderBy(desc(jobPosts.createdAt))
      .limit(10),
    canSeePayments
      ? db
          .select({
            id: subscriptions.id,
            status: subscriptions.status,
            startedAt: subscriptions.startedAt,
            craftsman: craftsmen.name,
          })
          .from(subscriptions)
          .innerJoin(craftsmen, eq(craftsmen.id, subscriptions.craftsmanId))
          .where(and(eq(subscriptions.status, "active"), gte(subscriptions.startedAt, since)))
          .orderBy(desc(subscriptions.startedAt))
          .limit(10)
      : Promise.resolve([]),
  ]);

  const [pendingPayments] = canSeePayments
    ? await db
        .select({ n: sql<number>`count(*)::int` })
        .from(payments)
        .where(eq(payments.status, "pending"))
    : [{ n: 0 }];

  const cards = [
    { label: "حرفيون", value: craftsmenCount, href: "/dashboard/craftsmen", icon: "tools" },
    { label: "طلبات مباشرة", value: leadsCount, href: "/dashboard/requests", icon: "chat" },
    { label: "عروض أسعار", value: quotesCount, href: "/dashboard/requests", icon: "scale" },
    { label: "طلبات السوق", value: requestsCount, href: "/dashboard/requests", icon: "megaphone" },
    { label: "منتجات معروضة", value: productsCount, href: "/dashboard/store", icon: "tag" },
    { label: "إعلانات وظائف", value: jobsCount, href: "/dashboard/store", icon: "briefcase" },
  ];

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">مراقبة نشاط الحرفيين</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          دي شاشة مراقبة فقط — بتعرض اللي الحرفيون بيعملوه على المنصة بدون أي تسجيل حرفة أو نشر أو اشتراك
          من حساب الإدارة. للتحكم الكامل استخدم أقسام «إدارة الحرفيين»، «طلبات السوق»، «المتجر والوظائف»
          و«مراجعة المدفوعات».
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="card card-hover flex items-center gap-3 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-sand">
              <Icon name={card.icon} className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs text-ink-3">{card.label}</span>
              <span className="stat-num block text-2xl tabular-nums">{card.value.toLocaleString("ar-EG-u-nu-latn")}</span>
            </span>
          </Link>
        ))}
      </div>

      {canSeePayments ? (
        <p className="rounded-xl bg-sand-2 px-4 py-3 text-sm text-ink-2">
          <Icon name="wallet" className="me-1 inline size-4 text-clay" />
          طلبات دفع قيد المراجعة: <strong className="tabular-nums">{pendingPayments?.n ?? 0}</strong> —{" "}
          <Link href="/dashboard/payments" className="font-semibold text-clay underline">
            راجعها من هنا
          </Link>
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">آخر الطلبات المباشرة للحرفيين</h2>
            <Link href="/dashboard/requests" className="text-micro text-clay">
              الكل
            </Link>
          </header>
          <ul className="divide-y divide-ink/10">
            {recentLeads.map((row) => (
              <li key={row.id} className="flex min-w-0 items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{row.craftsman}</span>
                  <span className="block truncate text-micro text-ink-3">
                    العميل: {row.name} • {row.status === "new" ? "جديد" : row.status === "done" ? "مكتمل" : "تم التواصل"}
                  </span>
                </span>
                <span className="shrink-0 text-micro text-ink-3">{timeAgo(row.createdAt)}</span>
              </li>
            ))}
            {!recentLeads.length ? <li className="p-6 text-center text-sm text-ink-3">مفيش طلبات مباشرة لسه.</li> : null}
          </ul>
        </section>

        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">آخر عروض الأسعار</h2>
            <span className="chip text-micro tabular-nums">{quotesCount}</span>
          </header>
          <ul className="divide-y divide-ink/10">
            {recentQuotes.map((row) => (
              <li key={row.id} className="flex min-w-0 items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{row.craftsman}</span>
                  <span className="block truncate text-micro text-ink-3">{row.requestTitle}</span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block tabular-nums">{row.price.toLocaleString("ar-EG-u-nu-latn")} ج.م</span>
                  <span className="block text-micro text-ink-3">{timeAgo(row.createdAt)}</span>
                </span>
              </li>
            ))}
            {!recentQuotes.length ? <li className="p-6 text-center text-sm text-ink-3">مفيش عروض لسه.</li> : null}
          </ul>
        </section>

        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">آخر عمليات بيع في المتجر</h2>
            <Link href="/dashboard/store" className="text-micro text-clay">
              المتجر
            </Link>
          </header>
          <ul className="divide-y divide-ink/10">
            {recentOrders.map((row) => (
              <li key={row.id} className="flex min-w-0 items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{row.product}</span>
                  <span className="block truncate text-micro text-ink-3">المشتري: {row.buyer ?? "—"}</span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block tabular-nums">
                    {(row.quantity * row.unitPrice).toLocaleString("ar-EG-u-nu-latn")} ج.م
                  </span>
                  <span className="block text-micro text-ink-3">{timeAgo(row.createdAt)}</span>
                </span>
              </li>
            ))}
            {!recentOrders.length ? <li className="p-6 text-center text-sm text-ink-3">مفيش مبيعات لسه.</li> : null}
          </ul>
        </section>

        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">آخر إعلانات الوظائف</h2>
            <span className="chip text-micro tabular-nums">{jobsCount}</span>
          </header>
          <ul className="divide-y divide-ink/10">
            {recentJobs.map((row) => (
              <li key={row.id} className="flex min-w-0 items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{row.title}</span>
                  <span className="block truncate text-micro text-ink-3">
                    {row.author} • {row.kind === "hiring" ? "مطلوب حرفي" : "بيدور على شغل"}
                  </span>
                </span>
                <span className="shrink-0 text-micro text-ink-3">{timeAgo(row.createdAt)}</span>
              </li>
            ))}
            {!recentJobs.length ? <li className="p-6 text-center text-sm text-ink-3">مفيش إعلانات لسه.</li> : null}
          </ul>
        </section>
      </div>

      {canSeePayments && activeSubs.length ? (
        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">اشتراكات نشطة (مراقبة)</h2>
            <Link href="/dashboard/payments" className="text-micro text-clay">
              المدفوعات
            </Link>
          </header>
          <ul className="divide-y divide-ink/10">
            {activeSubs.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0 truncate">{row.craftsman}</span>
                <span className="shrink-0 text-micro text-ink-3">{timeAgo(row.startedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!allowed.allowed ? (
        <p className="text-micro text-ink-3">بعض الأرقام مقفولة لأن حسابك مش من فريق التحليلات.</p>
      ) : null}
    </div>
  );
}
