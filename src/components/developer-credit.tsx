import { DEVELOPER_NAME, DEVELOPER_URL } from "@/lib/footer";

/**
 * Developer credit — fixed in code, not editable from any dashboard screen.
 * Rendered on the public footer, the workspace sidebar and every dashboard page.
 *
 * `tone="dark"` = placed on a dark (ink) surface, `tone="light"` = on a light (sand) one.
 */
export function DeveloperCredit({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const muted = tone === "dark" ? "text-sand/60" : "text-ink-3"; // 4.2:1 → AA on the ink footer
  const link =
    tone === "dark"
      ? "text-clay-2 underline underline-offset-2 transition-colors hover:text-gold"
      : "text-clay underline underline-offset-2 transition-colors hover:text-ink";

  return (
    <span
      className={`block whitespace-nowrap font-mono leading-none tracking-tight ${muted} ${className}`}
      style={{ fontSize: "clamp(8.5px, 2.55vw, 11px)" }}
      dir="ltr"
      translate="no"
    >
      &lt;Developed by =&quot;
      <a
        href={DEVELOPER_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`font-semibold ${link}`}
      >
        {DEVELOPER_NAME}
      </a>
      ™&quot; andPowerd=true/&gt;
    </span>
  );
}
