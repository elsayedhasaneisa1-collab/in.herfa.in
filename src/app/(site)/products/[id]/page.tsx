import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { PhotoStrip } from "@/components/photo-viewer";
import { ProductActions } from "@/components/product-actions";
import { ConfirmAction } from "@/components/confirm-action";
import { deleteCommentAction } from "@/app/actions/market";
import { getCurrentUser } from "@/lib/auth";
import { getAccess } from "@/lib/guard";
import { getProduct, listProductComments, platformFeeFor } from "@/lib/market";
import { getSiteUrl } from "@/lib/site-url";
import { getSettings } from "@/lib/settings";
import { timeAgo } from "@/lib/utils";

type Params = Promise<{ id: string }>;

async function load(id: string) {
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) return null;
  return getProduct(productId);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const product = await load(id);
  if (!product || product.status !== "active") notFound();
  const origin = await getSiteUrl();
  const title = `${product.title} — ${product.price > 0 ? `${product.price} ج.م` : "سوق المنتجات"} | حِرفتي`;
  const description = product.description.slice(0, 160) || `${product.title} في سوق منتجات حِرفتي.`;
  return {
    title,
    description,
    alternates: { canonical: `${origin}/products/${product.id}` },
    openGraph: {
      title,
      description,
      url: `${origin}/products/${product.id}`,
      type: "website",
      locale: "ar_EG",
      images: product.images[0] ? [{ url: product.images[0] }] : [],
    },
    robots: { index: true, follow: true },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const product = await load(id);
  if (!product) notFound();

  const [viewer, access, settings] = await Promise.all([getCurrentUser(), getAccess(), getSettings()]);
  const isTeam = !!access && access.permissions.has("market.manage");
  const isSeller = !!viewer && viewer.id === product.sellerId;

  // A hidden or pending product is only for its seller and the moderation team.
  if (product.status !== "active" && !isSeller && !isTeam) notFound();

  const [comments, origin] = await Promise.all([listProductComments(product.id, 40), getSiteUrl()]);
  const { fee } = platformFeeFor(product.price, settings.productProfitPct);

  return (
    <section className="shell py-8">
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-micro text-ink-3">
        <Link href="/products" className="inline-flex items-center gap-1 hover:text-clay">
          <Icon name="arrowLeft" className="size-3.5 rotate-180" />
          سوق المنتجات
        </Link>
        <span>/</span>
        <span className="truncate">{product.title}</span>
      </nav>

      {product.status !== "active" ? (
        <p className="mb-4 rounded-xl bg-gold/12 px-4 py-3 text-sm text-[#8a6412]">
          المنتج ده {product.status === "hidden" ? "مخفي بقرار الإدارة" : "لسه تحت المراجعة"} — ظاهر لك
          {isSeller ? " لأنك الناشر" : " لأنك من فريق الإشراف"}.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="min-w-0 space-y-4">
          {Array.isArray(product.images) && product.images.length ? (
            <PhotoStrip photos={product.images} title={product.title} thumb="md" className="mt-0" />
          ) : null}

          <div className="card min-w-0 p-5">
            <h1 className="text-2xl sm:text-3xl">{product.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink-3">
              <span className="inline-flex items-center gap-1">
                <Icon name="idcard" className="size-3.5 text-clay" />
                الناشر: <strong className="font-semibold text-ink-2">{product.sellerName}</strong>
              </span>
              {product.city ? (
                <span className="inline-flex items-center gap-1">
                  <Icon name="pin" className="size-3.5 text-clay" />
                  {product.city}
                  {product.area ? ` — ${product.area}` : ""}
                </span>
              ) : null}
              <span>{timeAgo(product.createdAt)}</span>
              <span className="tabular-nums">
                {product.likes} إعجاب • {product.commentsCount} تعليق
              </span>
            </p>

            <p className="mt-4 text-2xl font-bold text-clay tabular-nums">
              {product.price > 0 ? `${product.price.toLocaleString("ar-EG-u-nu-latn")} ج.م` : "السعر حسب الاتفاق"}
            </p>

            {product.description ? (
              <div className="mt-4 max-w-prose text-sm leading-8 text-ink-2 [overflow-wrap:anywhere]">
                {product.description}
              </div>
            ) : null}

            <p className="mt-4 rounded-xl bg-sand-2 px-3 py-2 text-micro leading-6 text-ink-3">
              الدفع والتسليم بينك وبين البائع مباشرة. المنصة بتاخد{" "}
              <span className="tabular-nums">{settings.productProfitPct}%</span> من قيمة الطلب
              {fee > 0 ? (
                <>
                  {" "}(<span className="tabular-nums">{fee.toLocaleString("ar-EG-u-nu-latn")} ج.م</span> على المنتج ده)
                </>
              ) : null}
              ، والباقي حق البائع كامل.
            </p>
          </div>

          <div className="card min-w-0 overflow-hidden">
            <header className="flex items-center justify-between border-b border-ink/10 p-4">
              <h2 className="text-lg font-bold">التعليقات</h2>
              <span className="chip text-micro tabular-nums">{comments.length}</span>
            </header>
            <ul className="divide-y divide-ink/10">
              {comments.map((comment) => (
                <li key={comment.id} className="flex flex-wrap items-start justify-between gap-2 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-micro font-bold text-ink-2">
                      {comment.authorName} <span className="font-normal text-ink-3">• {timeAgo(comment.createdAt)}</span>
                    </p>
                    <p className="mt-1 text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">{comment.body}</p>
                  </div>
                  {viewer && (viewer.id === comment.authorId || isTeam) ? (
                    <ConfirmAction
                      action={deleteCommentAction}
                      fields={[{ name: "id", value: comment.id }]}
                      label="حذف"
                      icon="close"
                      tone="danger"
                      triggerClassName="btn btn-ghost shrink-0 px-2.5 py-1.5 text-micro text-clay"
                      title="حذف التعليق؟"
                      description="التعليق هيتشال نهائياً من صفحة المنتج."
                      confirmLabel="حذف"
                    />
                  ) : null}
                </li>
              ))}
              {!comments.length ? (
                <li className="p-6 text-center text-sm text-ink-3">مفيش تعليقات لسه — كن أول من يسأل.</li>
              ) : null}
            </ul>
          </div>
        </div>

        <aside className="min-w-0 space-y-4">
          <ProductActions
            productId={product.id}
            signedIn={!!viewer}
            viewerId={viewer?.id ?? null}
            sellerId={product.sellerId}
            reaction={product.mine.reaction}
            saved={product.mine.saved}
            likes={product.likes}
            dislikes={product.dislikes}
            price={product.price}
            fee={fee}
          />

          <div className="card p-5">
            <h2 className="text-base font-bold">مشاركة المنتج</h2>
            <p className="mt-1 text-micro leading-6 text-ink-3 [overflow-wrap:anywhere]" dir="ltr">
              {origin.replace(/^https?:\/\//, "")}/products/{product.id}
            </p>
            <Link href="/complaints" className="btn btn-ghost mt-3 w-full justify-center px-3 py-2 text-xs">
              <Icon name="flag" className="size-4" />
              الإبلاغ عن المنتج
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
