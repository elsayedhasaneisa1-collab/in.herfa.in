"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grain relative grid min-h-[80vh] place-items-center overflow-hidden px-6 py-16">
      <div className="pointer-events-none absolute -top-32 right-[-10%] size-[28rem] rounded-full bg-clay/12 blur-[110px]" />
      <div className="card relative w-full max-w-lg p-8 text-center sm:p-10">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-clay/12 font-display text-3xl text-clay">!</span>
        <h1 className="mt-5 text-3xl">حصلت مشكلة بسيطة</h1>
        <p className="mt-3 leading-8 text-ink-2">
          الصفحة دي ما اتحمّلتش دلوقتي. جرّب تاني بعد لحظات، أو كمّل تصفّح الحرفيين من الدليل.
        </p>
        <div className="mt-7 grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={reset} className="btn btn-primary justify-center">
            إعادة المحاولة
          </button>
          <Link href="/craftsmen" className="btn btn-outline justify-center">
            دليل الحرفيين
          </Link>
        </div>
        <Link href="/" className="mt-3 inline-block text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline">
          العودة للرئيسية
        </Link>
        {error.digest && (
          <p className="mt-6 font-mono text-[11px] text-ink-3" dir="ltr">
            ref: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
