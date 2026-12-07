import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { productOrders, products, users } from "@/db/schema";
import { deleteJobPostAction, deleteProductAction, saveStoreSettingsAction } from "@/app/actions/store";
import { ConfirmAction } from "@/components/confirm-action";
import { canAccess } from "@/lib/guard";
import { getStoreSettings, listJobs, productImageUrl } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

/** Owner / moderators: store settings, product moderation, sales & commission, job posts. */
export async function StoreAdminSection() {
  const allowed = await canAccess("reports.manage");
  if (!allowed.allowed) redirect("/dashboard?denied=1");
  const canSettings = (await canAccess("settings.manage")).allowed;
  const [settings, recent, orders, totals, hiring, seeking] = await Promise.all([
    getStoreSettings(),
    db
      .select({
        p: { id: products.id, title: products.title, price: products.price, createdAt: products.createdAt, imageCount: sql<number>`jsonb_array_length(${products.images})` },
        seller: users.name,
      })
      .from(products)
      .innerJoin(users, eq(users.id, products.sellerId))
      .orderBy(desc(products.createdAt))
      .limit(60),
    db.select().from(productOrders).orderBy(desc(productOrders.createdAt)).limit(40),
    db
      .select({
        orders: sql<number>`count(*)::int`,
        sales: sql<number>`coalesce(sum(${productOrders.unitPrice} * ${productOrders.quantity}) filter (where ${productOrders.status} = 'done'), 0)::int`,
        commission: sql<number>`coalesce(sum(${productOrders.commissionAmount}) filter (where ${productOrders.status} = 'done'), 0)::int`,
      })
      .from(productOrders),
    listJobs("hiring").catch(() => []),
    listJobs("seeking").catch(() => []),
  ]);
  const t = totals[0] ?? { orders: 0, sales: 0, commission: 0 };
  const money = (n: number) => `${n.toLocaleString("ar-EG")} ج.م`;

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">المتجر والوظائف</h1>
        <p className="mt-2 text-ink-2">إعدادات المتجر، مراجعة المنتجات وحذف المسيء منها، المبيعات والعمولة، وإعلانات الوظائف.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[["طلبات الشراء", t.orders.toLocaleString("ar-EG")], ["مبيعات مكتملة", money(t.sales)], ["عمولة المنصة", money(t.commission)]].map(([k, v]) => (
          <div key={k} className="card min-w-0 p-3 sm:p-4">
            <p className="truncate text-xs text-ink-3">{k}</p>
            <p className="stat-num mt-1 truncate text-lg sm:text-2xl">{v}</p>
          </div>
        ))}
      </div>

      {canSettings ? (
        <form action={saveStoreSettingsAction} className="card grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="st-com">نسبة ربح المنصة من المبيعات %</label>
            <input id="st-com" name="commissionPercent" type="number" min={0} max={50} defaultValue={settings.commissionPercent} className="input" dir="ltr" />
            <p className="mt-1 text-xs text-ink-3">0 = بدون ربح (مفيش أي علامة بتظهر للمستخدمين).</p>
          </div>
          <div>
            <label className="label" htmlFor="st-img">عدد صور المنتج المسموح</label>
            <input id="st-img" name="maxImages" type="number" min={1} max={10} defaultValue={settings.maxImages} className="input" dir="ltr" />
          </div>
          <button className="btn btn-primary justify-center">حفظ الإعدادات</button>
        </form>
      ) : null}

      <section className="card min-w-0 overflow-hidden">
        <h2 className="border-b border-ink/10 p-4 text-lg font-bold">أحدث المنتجات</h2>
        <ul className="divide-y divide-ink/10">
          {recent.map(({ p, seller }) => (
            <li key={p.id} className="flex items-center gap-3 p-3">
              <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-sand-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.imageCount > 0 ? <img src={productImageUrl(p.id)} alt="" loading="lazy" className="size-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/shop/${p.id}`} className="block truncate text-sm font-semibold hover:text-clay">{p.title}</Link>
                <p className="truncate text-xs text-ink-3">{seller} • {money(p.price)} • {timeAgo(p.createdAt)}</p>
              </div>
              <ConfirmAction action={deleteProductAction} fields={[{ name: "id", value: p.id }]} title="حذف المنتج كمحتوى مسيء؟" description="هيتحذف نهائياً وهيوصل إشعار للبائع." confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost shrink-0 px-2.5 py-1.5 text-xs text-clay" busyLabel="جاري الحذف…" />
            </li>
          ))}
          {!recent.length ? <li className="p-4 text-sm text-ink-3">مفيش منتجات لسه.</li> : null}
        </ul>
      </section>

      <section className="card min-w-0 overflow-hidden">
        <h2 className="border-b border-ink/10 p-4 text-lg font-bold">طلبات الشراء</h2>
        <ul className="divide-y divide-ink/10">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <span className="min-w-0 truncate">{o.productTitle} × {o.quantity.toLocaleString("ar-EG")} — {money(o.unitPrice * o.quantity)}</span>
              <span className="shrink-0 text-xs text-ink-3">
                {o.commissionAmount ? `عمولة ${money(o.commissionAmount)} • ` : ""}{o.status} • {timeAgo(o.createdAt)}
              </span>
            </li>
          ))}
          {!orders.length ? <li className="p-4 text-sm text-ink-3">مفيش طلبات شراء لسه.</li> : null}
        </ul>
      </section>

      <section className="card min-w-0 overflow-hidden">
        <h2 className="border-b border-ink/10 p-4 text-lg font-bold">إعلانات الوظائف ({(hiring.length + seeking.length).toLocaleString("ar-EG")})</h2>
        <ul className="divide-y divide-ink/10">
          {[...hiring, ...seeking].map(({ post, author }) => (
            <li key={post.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold">{post.title}</p>
                <p className="truncate text-xs text-ink-3">{post.kind === "hiring" ? "طلب حرفي" : "بحث عن عمل"} • {author} • {timeAgo(post.createdAt)}</p>
              </div>
              <ConfirmAction action={deleteJobPostAction} fields={[{ name: "id", value: post.id }]} title="حذف الإعلان؟" confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost shrink-0 px-2.5 py-1.5 text-xs text-clay" busyLabel="جاري الحذف…" />
            </li>
          ))}
          {!hiring.length && !seeking.length ? <li className="p-4 text-sm text-ink-3">مفيش إعلانات.</li> : null}
        </ul>
      </section>
    </div>
  );
}
