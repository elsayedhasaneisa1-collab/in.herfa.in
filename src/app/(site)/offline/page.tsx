import brand from "@/config/brand.json";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "بدون اتصال" };

export default function OfflinePage() {
  return (
    <section className="shell py-24 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.appIcon} alt="حِرفتي" className="mx-auto size-20 rounded-3xl" />
      <h1 className="mt-6 text-3xl">مفيش اتصال بالإنترنت</h1>
      <p className="mx-auto mt-3 max-w-md leading-8 text-ink-2">
        الصفحات اللي زرتها قبل كده متاحة offline. أول ما الاتصال يرجع، حمّل الصفحة تاني وهتلاقي
        كل حاجة شغالة.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-clay">
          <Icon name="arrowRight" className="size-4" />
          إعادة المحاولة
        </Link>
        <Link href="/help" className="btn btn-outline">
          مركز المساعدة
        </Link>
      </div>
    </section>
  );
}
