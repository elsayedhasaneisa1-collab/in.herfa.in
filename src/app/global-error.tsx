"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          fontFamily: '"IBM Plex Sans Arabic", "Tajawal", system-ui, sans-serif',
          background: "linear-gradient(180deg,#faf9f6 0%,#f3eee4 100%)",
          color: "#242426",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 24,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 560,
              background: "rgba(255,255,255,0.94)",
              border: "1px solid #e7dfd1",
              borderRadius: 28,
              padding: "40px 28px",
              textAlign: "center",
              boxShadow: "0 24px 70px -32px rgba(36,36,38,0.35)",
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                margin: "0 auto",
                borderRadius: 18,
                display: "grid",
                placeItems: "center",
                color: "#d52531",
                background: "rgba(213,37,49,0.1)",
                border: "1px solid rgba(213,37,49,0.2)",
                fontSize: 28,
                fontWeight: 800,
              }}
            >
              !
            </div>
            <p style={{ margin: "18px 0 0", color: "#d52531", fontWeight: 700 }}>حدث خطأ مؤقت</p>
            <h1 style={{ margin: "8px 0 0", fontSize: 34, lineHeight: 1.2 }}>نعمل على إصلاح الأمر</h1>
            <p style={{ margin: "14px auto 0", maxWidth: 420, color: "#57544e", lineHeight: 1.9 }}>
              قد تكون هناك مشكلة مؤقتة في الاتصال أو في تهيئة قاعدة البيانات. جرّب إعادة المحاولة بعد
              لحظات.
            </p>
            {error?.digest ? (
              <p style={{ margin: "10px 0 0", color: "#8a847a", fontSize: 12 }}>رمز الخطأ: {error.digest}</p>
            ) : null}
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 24 }}>
              <button
                type="button"
                onClick={reset}
                style={{
                  minWidth: 170,
                  padding: "12px 18px",
                  borderRadius: 14,
                  border: 0,
                  background: "#d52531",
                  color: "#fff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                إعادة المحاولة
              </button>
              <a
                href="/"
                style={{
                  minWidth: 170,
                  padding: "12px 18px",
                  borderRadius: 14,
                  border: "1px solid #d7cfc2",
                  color: "#242426",
                  textDecoration: "none",
                  fontWeight: 700,
                  background: "#fff",
                }}
              >
                الصفحة الرئيسية
              </a>
            </div>
            <p style={{ margin: "18px auto 0", maxWidth: 460, color: "#8a847a", fontSize: 12, lineHeight: 1.8 }}>
              في بيئة الإنتاج تأكد من ضبط <code>DATABASE_URL</code> وتطبيق <code>schema.sql</code> على قاعدة البيانات.
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
