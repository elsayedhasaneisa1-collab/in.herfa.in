"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/icons";
import { StatePage } from "@/components/state-page";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatePage
      image="/images/states/error.png"
      imageAlt="حرفي بيصلّح ترس كبير بمفتاح"
      badge="عطل مؤقت"
      title={
        <>
          فيه حاجة <span className="text-clay">بنصلّحها</span> حالاً
        </>
      }
      description="الصفحة دي ما اتحمّلتش دلوقتي. فريقنا شغال عليها — جرّب تاني بعد لحظات، أو كمّل تصفّح الحرفيين."
      actions={
        <>
          <button type="button" onClick={reset} className="btn btn-primary">
            <Icon name="refresh" className="size-4" />
            إعادة المحاولة
          </button>
          <Link href="/craftsmen" className="btn btn-outline">
            <Icon name="search" className="size-4" />
            دليل الحرفيين
          </Link>
          <Link href="/" className="btn btn-ghost">
            الرئيسية
          </Link>
        </>
      }
      footnote={
        error.digest ? (
          <span dir="ltr" className="font-mono">
            ref: {error.digest}
          </span>
        ) : null
      }
    />
  );
}
