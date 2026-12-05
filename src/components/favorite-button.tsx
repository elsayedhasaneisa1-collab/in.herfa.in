"use client";

import { useEffect, useState } from "react";
import { toggleFavorite } from "@/app/actions/public";
import { Icon } from "@/components/icons";

export function FavoriteButton({ craftsmanId }: { craftsmanId: number }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSaved(window.localStorage.getItem(`hirfa_fav_${craftsmanId}`) === "1");
  }, [craftsmanId]);

  async function toggle() {
    setBusy(true);
    try {
      let visitorKey = window.localStorage.getItem("hirfa_visitor");
      if (!visitorKey) {
        visitorKey = Math.random().toString(36).slice(2, 12);
        window.localStorage.setItem("hirfa_visitor", visitorKey);
      }
      document.cookie = `hirfa_visitor=${visitorKey}; path=/; max-age=2592000; samesite=lax`;

      const formData = new FormData();
      formData.set("craftsmanId", String(craftsmanId));
      formData.set("visitorKey", visitorKey);
      await toggleFavorite({}, formData);

      const next = !saved;
      setSaved(next);
      window.localStorage.setItem(`hirfa_fav_${craftsmanId}`, next ? "1" : "0");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={`btn ${saved ? "btn-clay" : "btn-outline"} px-4 py-2.5 text-sm`}
    >
      <Icon name="heart" className="size-4" filled={saved} />
      {saved ? "في المفضلة" : "احفظ"}
    </button>
  );
}
