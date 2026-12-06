"use client";

import { useSyncExternalStore, useState } from "react";
import { toggleFavorite } from "@/app/actions/public";
import { Icon } from "@/components/icons";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("hirfati-favorites", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("hirfati-favorites", listener);
  };
}
export function FavoriteButton({ craftsmanId }: { craftsmanId: number }) {
  const storageKey = `hirfa_fav_${craftsmanId}`;
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(storageKey) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const [busy, setBusy] = useState(false);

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
      const result = await toggleFavorite({}, formData);
      if (result.ok) {
        window.localStorage.setItem(storageKey, result.saved ? "1" : "0");
        window.dispatchEvent(new Event("hirfati-favorites"));
      }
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
