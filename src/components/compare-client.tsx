"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function CompareRedirectFromStorage({ hasSlugs }: { hasSlugs: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (hasSlugs) return;
    try {
      const raw = window.localStorage.getItem("hirfa_compare");
      if (!raw) return;
      const list = JSON.parse(raw) as Array<{ slug: string }>;
      if (Array.isArray(list) && list.length > 0) {
        const slugs = list.map((i) => encodeURIComponent(i.slug)).join(",");
        router.replace(`/compare?slugs=${slugs}`);
      }
    } catch {
      /* ignore */
    }
  }, [hasSlugs, router]);

  return null;
}
