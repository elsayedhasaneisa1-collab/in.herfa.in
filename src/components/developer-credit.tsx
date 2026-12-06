import { DEVELOPER_NAME, DEVELOPER_URL } from "@/lib/footer";

/**
 * Developer credit — hard-coded (not stored in the database, not part of any
 * settings form), rendered on the public site and on every dashboard page.
 */
export function DeveloperCredit({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  const dark = tone === "dark";
  return (
    <span
      className={`block whitespace-nowrap font-mono leading-none tracking-tight ${dark ? "text-sand/45" : "text-ink-3"} ${className}`}
      style={{ fontSize: "clamp(8.5px, 2.55vw, 11px)" }}
      dir="ltr"
      translate="no"
    >
      &lt;Developed by =&quot;
      <a
        href={DEVELOPER_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`font-semibold underline underline-offset-2 transition-colors ${
          dark ? "text-clay-2 hover:text-gold" : "text-clay hover:text-ink"
        }`}
      >
        {DEVELOPER_NAME}
      </a>
      ™&quot; andPowerd=true/&gt;
    </span>
  );
}
