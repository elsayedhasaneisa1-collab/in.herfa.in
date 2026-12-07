import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteProductAction, updateOrderStatusAction } from "@/app/actions/store";
import { ConfirmAction } from "@/components/confirm-action";
import { Icon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { getMyStore, productImageUrl } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "متجري", robots: { index: false, follow: false } };

const ORDER_LABEL: Record<string, string> = { new: "جديد", contacted: "تم التواصل", done: "تم البيع", cancelled: "ملغي" };
const PRODUCT_LABEL: Record<string, string> = { active: "معروض", sold: "تم البيع", hidden: "مخفي من الإدارة" };

export default async function MyStorePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/shop");
  const { mine, received, placed, favs } = await getMyStore(user.id);
  const money = (n: number) => `${n.toLocaleString("ar-EG")} ج.م`;

  return (
    <section className="shell py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl">متجري</h1>
        <Link href="/shop/new" className="btn btn-clay"><Icon name="plus" className="size-4" /> انشر منتج</Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card min-w-0 p-5">
          <h2 className="text-xl">منتجاتي ({mine.length.toLocaleString("ar-EG")})</h2>
          <ul className="mt-3 divide-y divide-ink/10">
            {mine.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-sand-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.imageCount > 0 ? <img src={productImageUrl(p.id)} alt="" loading="lazy" className="size-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/shop/${p.id}`} className="block truncate font-semibold hover:text-clay">{p.title}</Link>
                  <p className="text-xs text-ink-3">{money(p.price)} • {PRODUCT_LABEL[p.status] ?? p.status} • {p.likes.toLocaleString("ar-EG")} إعجاب</p>
                </div>
                <ConfirmAction action={deleteProductAction} fields={[{ name: "id", value: p.id }]} title="حذف المنتج نهائياً؟" confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost shrink-0 px-2.5 py-1.5 text-xs text-clay" busyLabel="جاري الحذف…" />
              </li>
            ))}
            {!mine.length ? <li className="py-3 text-sm text-ink-3">لسه ما نشرتش منتجات.</li> : null}
          </ul>
        </section>

        <section id="orders" className="card min-w-0 scroll-mt-24 p-5">
          <h2 className="text-xl">طلبات الشراء الواردة ({received.length.toLocaleString("ar-EG")})</h2>
          <ul className="mt-3 divide-y divide-ink/10">
            {received.map((o) => (
              <li key={o.id} className="space-y-2 py-3">
                <p className="text-sm"><span className="font-semibold">{o.productTitle}</span> × {o.quantity.toLocaleString("ar-EG")} — {money(o.unitPrice * o.quantity)}</p>
                <p className="text-xs text-ink-3" dir="ltr">{o.phone}</p>
                {o.note ? <p className="text-xs text-ink-2 [overflow-wrap:anywhere]">{o.note}</p> : null}
                <form action={updateOrderStatusAction} className="flex flex-wrap gap-1">
                  <input type="hidden" name="id" value={o.id} />
                  {Object.entries(ORDER_LABEL).map(([k, v]) => (
                    <button key={k} name="status" value={k} className={`rounded-lg border px-2.5 py-1.5 text-micro font-semibold ${o.status === k ? "border-ink bg-ink text-sand" : "border-ink/12 text-ink-2"}`}>{v}</button>
                  ))}
                </form>
              </li>
            ))}
            {!received.length ? <li className="py-3 text-sm text-ink-3">مفيش طلبات شراء لسه.</li> : null}
          </ul>
        </section>

        <section id="placed" className="card min-w-0 scroll-mt-24 p-5">
          <h2 className="text-xl">مشترياتي</h2>
          <ul className="mt-3 divide-y divide-ink/10">
            {placed.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 py-3 text-sm">
                <span className="min-w-0 truncate">{o.productTitle} × {o.quantity.toLocaleString("ar-EG")}</span>
                <span className="shrink-0 text-xs text-ink-3">{ORDER_LABEL[o.status] ?? o.status} • {timeAgo(o.createdAt)}</span>
              </li>
            ))}
            {!placed.length ? <li className="py-3 text-sm text-ink-3">ما طلبتش منتجات لسه.</li> : null}
          </ul>
        </section>

        <section className="card min-w-0 p-5">
          <h2 className="text-xl">المفضلة</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {favs.map((p) => (
              <li key={p.id} className="min-w-0">
                <Link href={`/shop/${p.id}`} className="block">
                  <div className="aspect-square overflow-hidden rounded-xl bg-sand-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.imageCount > 0 ? <img src={productImageUrl(p.id)} alt="" loading="lazy" className="size-full object-cover" /> : null}
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold">{p.title}</p>
                </Link>
              </li>
            ))}
            {!favs.length ? <li className="col-span-full text-sm text-ink-3">مفيش منتجات محفوظة.</li> : null}
          </ul>
        </section>
      </div>
    </section>
  );
}
