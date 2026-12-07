import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  deleteCommentAction,
  deleteProductAction,
  favoriteProductAction,
  reactProductAction,
  toggleSoldAction,
} from "@/app/actions/store";
import { ConfirmAction } from "@/components/confirm-action";
import { Icon } from "@/components/icons";
import { PhotoStrip } from "@/components/photo-viewer";
import { CommentForm, OrderForm } from "@/components/store-forms";
import { getCurrentUser } from "@/lib/auth";
import { canAccess } from "@/lib/guard";
import { getProduct, getProductComments, getViewerProductState, productImageUrl } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const row = await getProduct(Number((await params).id)).catch(() => null);
  if (!row || row.product.status === "hidden" || row.sellerStatus !== "active") notFound();
  return { title: `${row.product.title} — متجر حِرفتي`, description: row.product.description.slice(0, 160) || row.product.title };
}

export default async function ProductPage({ params }: { params: Params }) {
  const pid = Number((await params).id);
  const [row, user] = await Promise.all([getProduct(pid), getCurrentUser()]);
  if (!row || row.product.status === "hidden" || row.sellerStatus !== "active") notFound();
  const p = row.product;
  const [comments, state, mod] = await Promise.all([
    getProductComments(p.id),
    getViewerProductState(p.id, user?.id),
    canAccess("reports.manage"),
  ]);
  const isSeller = user?.id === p.sellerId;
  const moderator = mod.allowed;
  const pill = "inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition-colors";

  return (
    <section className="shell py-8">
      <nav aria-label="مسار التنقل" className="text-sm text-ink-3">
        <Link href="/shop" className="hover:text-clay">المتجر</Link> <span aria-hidden>‹</span> <span className="text-ink-2">{p.title}</span>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-3xl bg-sand-2">
            {p.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={productImageUrl(p.id)} alt={p.title} className="aspect-[4/3] w-full object-cover" />
            ) : null}
          </div>
          {p.images.length > 0 ? <PhotoStrip photos={p.images.map((_, i) => productImageUrl(p.id, i))} title={p.title} thumb="md" className="mt-3" /> : null}
        </div>

        <div className="min-w-0 space-y-5">
          <div>
            <h1 className="text-3xl leading-snug">{p.title}</h1>
            <p className="mt-2 text-3xl font-bold text-clay tabular-nums">{p.price.toLocaleString("ar-EG")} ج.م</p>
            {p.status === "sold" ? <p className="mt-2 inline-block rounded-full bg-ink px-3 py-1 text-xs font-bold text-sand">تم البيع</p> : null}
            <p className="mt-2 text-sm text-ink-3">
              {[p.category, p.city].filter(Boolean).join(" • ")}{p.category || p.city ? " • " : ""}{timeAgo(p.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form action={reactProductAction}>
              <input type="hidden" name="productId" value={p.id} />
              <input type="hidden" name="value" value="1" />
              <button className={`${pill} ${state.reaction === 1 ? "border-olive bg-olive/10 text-olive" : "border-ink/15 text-ink-2 hover:border-olive"}`} aria-pressed={state.reaction === 1} aria-label="إعجاب">
                <Icon name="check" className="size-4" /> {p.likes.toLocaleString("ar-EG")}
              </button>
            </form>
            <form action={reactProductAction}>
              <input type="hidden" name="productId" value={p.id} />
              <input type="hidden" name="value" value="-1" />
              <button className={`${pill} ${state.reaction === -1 ? "border-clay bg-clay/10 text-clay" : "border-ink/15 text-ink-2 hover:border-clay"}`} aria-pressed={state.reaction === -1} aria-label="عدم إعجاب">
                <Icon name="close" className="size-4" /> {p.dislikes.toLocaleString("ar-EG")}
              </button>
            </form>
            <form action={favoriteProductAction}>
              <input type="hidden" name="productId" value={p.id} />
              <button className={`${pill} ${state.favorite ? "border-clay bg-clay/10 text-clay" : "border-ink/15 text-ink-2 hover:border-clay"}`} aria-pressed={state.favorite}>
                <Icon name="heart" className="size-4" /> {state.favorite ? "في المفضلة" : "حفظ في المفضلة"}
              </button>
            </form>
          </div>

          <div className="card p-4">
            <p className="text-xs text-ink-3">البائع</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 font-semibold">
              {row.sellerName}
              <span className="chip text-micro">{row.sellerRole === "craftsman" ? "حرفي" : "عضو"}</span>
            </p>
            {row.sellerSlug ? (
              <Link href={`/craftsmen/${row.sellerSlug}`} className="mt-1 inline-block text-sm text-clay underline underline-offset-2">صفحة الحرفي</Link>
            ) : null}
          </div>

          {p.description ? <p className="whitespace-pre-line leading-8 text-ink-2">{p.description}</p> : null}

          {isSeller ? (
            <div className="flex flex-wrap gap-2">
              <form action={toggleSoldAction}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn btn-outline text-sm">{p.status === "sold" ? "رجّعه للعرض" : "علّم إنه اتباع"}</button>
              </form>
              <ConfirmAction action={deleteProductAction} fields={[{ name: "id", value: p.id }, { name: "back", value: "shop" }]} title="حذف المنتج نهائياً؟" description="هيتشال المنتج وصوره وتعليقاته من المتجر." confirmLabel="حذف" label="حذف المنتج" icon="trash" triggerClassName="btn btn-ghost text-sm text-clay" busyLabel="جاري الحذف…" />
            </div>
          ) : p.status === "active" ? (
            <div className="card p-4">
              <h2 className="mb-3 text-lg">طلب الشراء</h2>
              {user ? (
                <OrderForm productId={p.id} defaultPhone={user.phone ?? ""} />
              ) : (
                <Link href={`/login?next=${encodeURIComponent(`/shop/${p.id}`)}`} className="btn btn-clay w-full justify-center">سجّل دخولك عشان تشتري</Link>
              )}
            </div>
          ) : null}

          {moderator && !isSeller ? (
            <ConfirmAction action={deleteProductAction} fields={[{ name: "id", value: p.id }]} title="حذف المنتج كمحتوى مسيء؟" description="هيتحذف نهائياً وهيوصل إشعار للبائع، والعملية بتتسجل في سجل الإدارة." confirmLabel="حذف المنتج" label="حذف (إدارة)" icon="trash" triggerClassName="btn btn-ghost text-sm text-clay" busyLabel="جاري الحذف…" />
          ) : null}
        </div>
      </div>

      <section id="comments" className="mt-10 max-w-3xl scroll-mt-24">
        <h2 className="text-2xl">التعليقات ({comments.length.toLocaleString("ar-EG")})</h2>
        <div className="mt-4">
          {user ? (
            <CommentForm productId={p.id} />
          ) : (
            <Link href={`/login?next=${encodeURIComponent(`/shop/${p.id}`)}`} className="btn btn-outline">سجّل دخولك عشان تعلّق</Link>
          )}
        </div>
        <ul className="mt-5 divide-y divide-ink/10">
          {comments.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{c.author} <span className="font-normal text-ink-3">• {timeAgo(c.createdAt)}</span></p>
                <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">{c.body}</p>
              </div>
              {user && (user.id === c.userId || isSeller || moderator) ? (
                <ConfirmAction action={deleteCommentAction} fields={[{ name: "id", value: c.id }]} title="حذف التعليق؟" confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost shrink-0 px-2 py-1 text-xs text-clay" busyLabel="جاري الحذف…" />
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
