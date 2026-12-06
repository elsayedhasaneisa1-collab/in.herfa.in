"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f7f2e8", color: "#17140f" }}>
        <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <h1 style={{ fontSize: 24 }}>حدث خطأ مؤقت</h1>
            <p style={{ color: "#57503f" }}>جرّب تحديث الصفحة بعد لحظات.</p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, padding: "10px 18px", borderRadius: 12, border: 0, background: "#c8553d", color: "#fff", fontWeight: 700 }}
            >
              إعادة المحاولة
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
