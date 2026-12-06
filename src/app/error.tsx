"use client";

export default function ErrorBoundary({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center px-6 py-16">
      <div className="card w-full max-w-md p-8 text-center">
        <p className="font-display text-4xl text-clay">!</p>
        <h1 className="mt-3 text-2xl">حدث خطأ مؤقت</h1>
        <p className="mt-2 text-sm text-ink-2">
          جرّب تحديث الصفحة. لو استمرت المشكلة تواصل مع الدعم.
        </p>
        <button type="button" onClick={reset} className="btn btn-primary mt-5">
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
}
