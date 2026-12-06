"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

/** Resize + compress in the browser before upload (saves bandwidth and server CPU). */
async function compressImage(file: File, maxDim = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no ctx"));
        ctx.drawImage(img, 0, 0, w, h);
        ctx.imageSmoothingQuality = "high";
        // WebP is ~30% smaller; browsers without WebP encoding fall back to JPEG automatically.
        const webp = canvas.toDataURL("image/webp", 0.8);
        resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("invalid image"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

export function ImageUploader({
  name = "attachments",
  maxFiles = 3,
  label = "أرفق صور المشكلة (اختياري — حتى 3 صور)",
}: {
  name?: string;
  maxFiles?: number;
  label?: string;
}) {
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, maxFiles - images.length);
    if (!files.length) return;
    setBusy(true);
    try {
      const next: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const dataUrl = await compressImage(file);
        // Prefer Supabase Storage when configured; falls back to inline data URL
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dataUrl, name: file.name }),
          });
          if (res.ok) {
            const json = (await res.json()) as { url?: string };
            next.push(json.url || dataUrl);
            continue;
          }
        } catch {
          /* fall through to inline */
        }
        next.push(dataUrl);
      }
      setImages((prev) => [...prev, ...next].slice(0, maxFiles));
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={JSON.stringify(images)} />

      <div className="flex flex-wrap items-center gap-3">
        {images.map((src, idx) => (
          <div
            key={idx}
            className="relative size-20 overflow-hidden rounded-xl border border-ink/15 bg-sand-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
              aria-label="حذف الصورة"
              className="absolute left-1 top-1 grid size-5 place-items-center rounded-full bg-ink/85 text-sand"
            >
              <Icon name="close" className="size-3" />
            </button>
          </div>
        ))}

        {images.length < maxFiles ? (
          <label className="flex h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink/20 px-4 text-xs font-semibold text-ink-2 transition-colors hover:border-clay hover:text-clay">
            <Icon name="camera" className="size-5" />
            <span>{busy ? "جاري الضغط..." : "اختار صور"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={onFiles}
              className="sr-only"
              disabled={busy}
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
