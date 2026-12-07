"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmAction } from "@/components/confirm-action";
import {
  buyProductAction,
  commentProductAction,
  deleteProductAction,
  reactProductAction,
  saveProductAction,
  type MarketState,
} from "@/app/actions/market";

/**
 * Everything a visitor can do with one product: like / dislike, save, buy and comment.
 * Plain forms posting to server actions (works without JS), with a confirmation dialog
 * for the destructive ones and inline feedback for the rest.
 */
export function ProductActions({
  productId,
  signedIn,
  viewerId,
  sellerId,
  reaction,
  saved,
  likes,
  dislikes,
  price,
  fee,
}: {
  productId: number;
  signedIn: boolean;
  viewerId: number | null;
  sellerId: number;
  reaction: string | null;
  saved: boolean;
  likes: number;
  dislikes: number;
  price: number;
  fee: number;
}) {
  const [buyState, buyAction, buying] = useActionState<MarketState, FormData>(buyProductAction, {});
  const [commentState, commentAction, commenting] = useActionState<MarketState, FormData>(
    commentProductAction,
    {},
  );
  const [buyOpen, setBuyOpen] = useState(false);
  const isSeller = signedIn && viewerId === sellerId;

  if (!signedIn) {
    return (
      <div className="card space-y-3 p-5 text-center">
        <p className="text-sm leading-7 text-ink-2">
          سجّل الدخول عشان تعمل لايك، تحفظ المنتج في المفضلة، تعلّق، أو تشتري.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <a href={`/login?next=/products/${productId}`} className="btn btn-clay px-4 py-2 text-sm">
            تسجيل الدخول
          </a>
          <a href="/register" className="btn btn-outline px-4 py-2 text-sm">
            افتح حساب
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <form action={reactProductAction}>
          <input type="hidden" name="id" value={productId} />
          <input type="hidden" name="kind" value="like" />
          <button
            type="submit"
            aria-pressed={reaction === "like"}
            className={`btn px-3.5 py-2 text-xs ${
              reaction === "like" ? "bg-olive text-white" : "btn-outline"
            }`}
          >
            <Icon name="heart" className="size-4" filled={reaction === "like"} />
            <span className="tabular-nums">{likes}</span>
            إعجاب
          </button>
        </form>

        <form action={reactProductAction}>
          <input type="hidden" name="id" value={productId} />
          <input type="hidden" name="kind" value="dislike" />
          <button
            type="submit"
            aria-pressed={reaction === "dislike"}
            className={`btn px-3.5 py-2 text-xs ${
              reaction === "dislike" ? "bg-clay text-white" : "btn-outline"
            }`}
          >
            <Icon name="close" className="size-4" />
            <span className="tabular-nums">{dislikes}</span>
            مش مناسب
          </button>
        </form>

        <form action={saveProductAction}>
          <input type="hidden" name="id" value={productId} />
          <button
            type="submit"
            aria-pressed={saved}
            className={`btn px-3.5 py-2 text-xs ${saved ? "bg-ink text-sand" : "btn-ghost"}`}
          >
            <Icon name="bookmark" className="size-4" filled={saved} />
            {saved ? "محفوظ في المفضلة" : "حفظ في المفضلة"}
          </button>
        </form>

        {isSeller ? (
          <ConfirmAction
            action={deleteProductAction}
            fields={[{ name: "id", value: productId }]}
            label="حذف المنتج"
            icon="close"
            tone="danger"
            triggerClassName="btn btn-ghost px-3.5 py-2 text-xs text-clay"
            title="حذف المنتج من السوق؟"
            description="المنتج هيتشال بكل صوره وتعليقاته وطلبات الشراء المرتبطة به. العملية ما بترجعش."
            confirmLabel="حذف نهائي"
          />
        ) : (
          <button
            type="button"
            onClick={() => setBuyOpen((v) => !v)}
            className="btn btn-clay px-4 py-2 text-sm"
          >
            <Icon name="wallet" className="size-4" />
            شراء
          </button>
        )}
      </div>

      {!isSeller && buyOpen ? (
        <form action={buyAction} className="card space-y-3 p-5">
          <h2 className="text-lg font-bold">إتمام طلب الشراء</h2>
          <p className="text-sm leading-7 text-ink-2">
            السعر <strong className="text-ink tabular-nums">{price.toLocaleString("ar-EG-u-nu-latn")} ج.م</strong>
            {fee > 0 ? (
              <>
                {" "}— منه <span className="tabular-nums">{fee.toLocaleString("ar-EG-u-nu-latn")} ج.م</span> رسوم
                المنصة، والباقي للبائع. الدفع والتسليم بينك وبين البائع مباشرة.
              </>
            ) : (
              " — من غير أي رسوم منصة على الطلب ده."
            )}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="label">اسمك</span>
              <input name="buyerName" className="input" maxLength={80} required />
            </label>
            <label>
              <span className="label">رقم الموبايل</span>
              <input name="buyerPhone" className="input" dir="ltr" maxLength={20} required />
            </label>
          </div>
          <label>
            <span className="label">ملاحظات للبائع (اختياري)</span>
            <textarea name="note" className="input" rows={2} maxLength={400} />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={buying} className="btn btn-clay px-4 py-2 text-sm">
              <Icon name="check" className="size-4" />
              {buying ? "جاري التسجيل…" : "تأكيد طلب الشراء"}
            </button>
            <button type="button" onClick={() => setBuyOpen(false)} className="btn btn-ghost px-3 py-2 text-xs">
              إلغاء
            </button>
          </div>
          {buyState?.ok ? (
            <p role="status" className="rounded-xl bg-olive/10 px-3 py-2 text-sm text-olive">
              {buyState.ok}
            </p>
          ) : null}
          {buyState?.error ? (
            <p role="alert" className="rounded-xl bg-clay/10 px-3 py-2 text-sm text-clay">
              {buyState.error}
            </p>
          ) : null}
        </form>
      ) : null}

      <form action={commentAction} className="card space-y-3 p-5">
        <h2 className="text-lg font-bold">أضف تعليق</h2>
        <input type="hidden" name="id" value={productId} />
        <textarea
          name="body"
          className="input"
          rows={3}
          minLength={2}
          maxLength={500}
          required
          placeholder="اسأل عن التفاصيل أو اكتب تجربتك…"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={commenting} className="btn btn-outline px-4 py-2 text-sm">
            <Icon name="chat" className="size-4" />
            {commenting ? "جاري النشر…" : "نشر التعليق"}
          </button>
          <span className="text-micro text-ink-3">التعليقات تحت إشراف الإدارة.</span>
        </div>
        {commentState?.ok ? (
          <p role="status" className="rounded-xl bg-olive/10 px-3 py-2 text-sm text-olive">
            {commentState.ok}
          </p>
        ) : null}
        {commentState?.error ? (
          <p role="alert" className="rounded-xl bg-clay/10 px-3 py-2 text-sm text-clay">
            {commentState.error}
          </p>
        ) : null}
      </form>
    </div>
  );
}
