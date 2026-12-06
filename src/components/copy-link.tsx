"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

export function CopyProfileLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/craftsmen/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <button type="button" onClick={copy} className="btn btn-outline px-3 py-2 text-xs">
      <Icon name={copied ? "check" : "share"} className="size-4 text-clay" />
      {copied ? "تم نسخ الرابط" : "نسخ رابط ملفي"}
      {copied ? <Icon name="check" className="size-4" /> : null}
    </button>
  );
}
