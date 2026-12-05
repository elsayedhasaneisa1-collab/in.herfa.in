"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

export function ShareRow({
  url,
  title,
  text,
  phone,
}: {
  url: string;
  title: string;
  text: string;
  phone?: string;
}) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);

  const links = [
    {
      icon: "whatsapp",
      label: "واتساب",
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    },
    {
      icon: "facebook",
      label: "فيسبوك",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      icon: "tiktok",
      label: "تيك توك",
      href: `https://www.tiktok.com/share?url=${encodedUrl}`,
    },
    {
      icon: "instagram",
      label: "انستجرام",
      href: `https://www.instagram.com/`,
    },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function nativeShare() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        /* user cancelled */
      }
    }
    await copy();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline px-3 py-2 text-xs"
        >
          <Icon name={link.icon} className="size-4" />
          {link.label}
        </a>
      ))}
      <button type="button" onClick={copy} className="btn btn-ghost px-3 py-2 text-xs">
        <Icon name="check" className="size-4" />
        {copied ? "اننسخ الرابط" : "نسخ الرابط"}
      </button>
      <button type="button" onClick={nativeShare} className="btn btn-ghost px-3 py-2 text-xs">
        <Icon name="share" className="size-4" />
        مشاركة
      </button>
      {phone ? (
        <a href={`tel:${phone}`} className="btn btn-ghost px-3 py-2 text-xs">
          <Icon name="phone" className="size-4" />
          اتصال
        </a>
      ) : null}
    </div>
  );
}
