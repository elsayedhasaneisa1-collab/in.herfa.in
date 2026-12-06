"use client";

import Link from "next/link";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[linear-gradient(180deg,#faf9f6_0%,#f3eee4_100%)] px-6 py-16 text-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(#d5253122 1px, transparent 1px), radial-gradient(#c9bfae33 1px, transparent 1px)",
          backgroundSize: "28px 28px, 44px 44px",
          backgroundPosition: "0 0, 12px 12px",
        }}
      />
      <div className="relative w-full max-w-xl rounded-[28px] border border-[#e7dfd1] bg-white/90 p-8 text-center shadow-[0_24px_70px_-32px_rgba(36,36,38,0.35)] backdrop-blur sm:p-10">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl border border-clay/20 bg-clay/10 text-clay">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5" />
            <path d="M12 16h.01" />
          </svg>
        </div>
        <p className="mt-5 text-sm font-bold text-clay">حدث خطأ مؤقت</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">نعمل على إصلاح الأمر</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-2 sm:text-base">
          قد تكون هناك مشكلة مؤقتة في الاتصال أو في تهيئة قاعدة البيانات. جرّب إعادة المحاولة، أو
          عُد إلى الصفحة الرئيسية.
        </p>
        {error?.digest ? (
          <p className="mt-3 text-xs text-ink-3">رمز الخطأ: {error.digest}</p>
        ) : null}
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="btn btn-primary min-w-[170px] !bg-[#d52531] hover:!bg-[#bf202b]">
            إعادة المحاولة
          </button>
          <Link href="/" className="btn btn-outline min-w-[170px]">
            الصفحة الرئيسية
          </Link>
        </div>
        <p className="mt-6 text-xs leading-6 text-ink-3">
          إذا استمرت المشكلة بعد نشر التطبيق، تأكد من ضبط <code>DATABASE_URL</code> وتطبيق
          <code> schema.sql </code> على قاعدة البيانات.
        </p>
      </div>
    </div>
  );
}
