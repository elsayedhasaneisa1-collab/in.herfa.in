"use client";

import { useState } from "react";
import { addGalleryItemAction } from "@/app/actions/dashboard";
import { Icon } from "@/components/icons";

async function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("ctx"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.74));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function GalleryAddForm() {
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressPhoto(file);
      setUrl(dataUrl);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      action={async (fd) => {
        await addGalleryItemAction(fd);
        setUrl("");
      }}
      className="mt-6 grid gap-3 rounded-2xl border border-dashed border-ink/15 p-4 sm:grid-cols-2"
    >
      <p className="font-semibold sm:col-span-2">إضافة صورة أو فيديو للمعرض</p>

      <div className="flex gap-2 sm:col-span-2">
        <button
          type="button"
          onClick={() => {
            setMediaType("image");
            setUrl("");
          }}
          className={`btn px-4 py-2 text-xs ${mediaType === "image" ? "btn-primary" : "btn-outline"}`}
        >
          <Icon name="image" className="size-4" />
          صورة عمل
        </button>
        <button
          type="button"
          onClick={() => {
            setMediaType("video");
            setUrl("");
          }}
          className={`btn px-4 py-2 text-xs ${mediaType === "video" ? "btn-primary" : "btn-outline"}`}
        >
          <Icon name="video" className="size-4" />
          رابط فيديو (يوتيوب / MP4)
        </button>
      </div>

      <input type="hidden" name="mediaType" value={mediaType} />

      {mediaType === "image" ? (
        <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
          <label className="btn btn-outline cursor-pointer px-4 py-2 text-xs">
            <Icon name="camera" className="size-4" />
            {busy ? "جاري التحميل..." : "رفع صورة من الجهاز"}
            <input type="file" accept="image/*" onChange={onPickFile} className="sr-only" />
          </label>
          <span className="text-xs text-ink-3">أو حط رابط الصورة:</span>
        </div>
      ) : null}

      <input
        name="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder={
          mediaType === "video"
            ? "https://www.youtube.com/watch?v=... أو رابط MP4"
            : "رابط الصورة أو ارفعها من جهازك"
        }
        className="input"
        dir="ltr"
        required
      />
      <input name="caption" placeholder="وصف مختصر (مثال: مطبخ زان مدينة نصر)" className="input" />
      {mediaType === "image" ? (
        <input
          name="beforeUrl"
          placeholder="صورة «قبل» (اختياري لمعرض قبل/بعد)"
          className="input sm:col-span-2"
          dir="ltr"
        />
      ) : null}

      <button type="submit" disabled={busy || !url} className="btn btn-primary sm:col-span-2">
        <Icon name="plus" className="size-4" />
        إضافة للمعرض
      </button>
    </form>
  );
}
