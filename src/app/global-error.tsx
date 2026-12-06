"use client";

/** Last-resort screen (replaces the root layout, so styles are inline). */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, minHeight: "100svh", background: "#f7f2e8", color: "#17140f", fontFamily: '"IBM Plex Sans Arabic","Tajawal",system-ui,sans-serif', display: "grid", placeItems: "center" }}>
        <main style={{ width: "min(560px, calc(100% - 40px))", textAlign: "center", padding: "32px 0" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/states/error.png" alt="" width={1000} height={667} style={{ width: "100%", height: "auto", borderRadius: 28, border: "1px solid rgba(23,20,15,.1)", boxShadow: "0 24px 50px -30px rgba(23,20,15,.5)" }} />
          <h1 style={{ fontFamily: '"Reem Kufi",serif', fontSize: 34, margin: "26px 0 8px" }}>فيه حاجة بنصلّحها حالاً</h1>
          <p style={{ color: "#57503f", lineHeight: 1.9, margin: 0 }}>جرّب تاني بعد لحظات. لو المشكلة استمرت ارجع للرئيسية.</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22, flexWrap: "wrap" }}>
            <button type="button" onClick={reset} style={{ background: "#c8553d", color: "#fff", border: 0, borderRadius: 999, padding: "12px 22px", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
              إعادة المحاولة
            </button>
            {/* last-resort screen: stays dependency-free (no next/link) */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ border: "1.5px solid rgba(23,20,15,.2)", color: "#17140f", borderRadius: 999, padding: "11px 22px", fontWeight: 700, fontSize: 15, textDecoration: "none" }}>
              الرئيسية
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
