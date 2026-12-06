import Link from "next/link";
import { Icon, Mark } from "@/components/icons";

export const metadata = { title: "الصفحة غير موجودة" };

export default function NotFound() {
  return (
    <div className="grain relative grid min-h-screen place-items-center overflow-hidden px-6 py-16">
      <div className="pointer-events-none absolute -top-32 right-[-10%] size-[30rem] rounded-full bg-clay/12 blur-[110px]" />
      <div className="pointer-events-none absolute bottom-[-15%] left-[-8%] size-[26rem] rounded-full bg-teal/10 blur-[110px]" />

      <div className="card relative w-full max-w-xl p-8 text-center sm:p-12">
        <div className="mx-auto w-fit">
          <Mark size={72} className="drop-shadow-[0_12px_28px_rgba(200,85,61,0.35)]" />
        </div>

        <p className="mt-6 font-display text-6xl leading-none text-clay">404</p>
        <h1 className="mt-3 text-3xl sm:text-4xl">الصفحة دي مش موجودة</h1>
        <p className="mt-3 text-ink-2">
          يمكن الرابط قديم أو اتكتب غلط. بس الحرفيين كلهم لسه مستنيينك — اختار وجهتك من هنا.
        </p>

        <div className="mt-8 grid gap-2 sm:grid-cols-2">
          <Link href="/" className="btn btn-primary justify-center">
            <Icon name="home" className="size-4" />
            الرئيسية
          </Link>
          <Link href="/craftsmen" className="btn btn-outline justify-center">
            <Icon name="search" className="size-4" />
            دليل الحرفيين
          </Link>
          <Link href="/requests" className="btn btn-outline justify-center">
            <Icon name="megaphone" className="size-4" />
            سوق الخدمات
          </Link>
          <Link href="/help" className="btn btn-outline justify-center">
            <Icon name="chat" className="size-4" />
            المساعدة
          </Link>
        </div>

        <p className="mt-8 text-xs text-ink-3">
          لو بتدور على حرفي معيّن، جرّب البحث من{" "}
          <Link href="/" className="font-semibold text-clay hover:underline">
            الصفحة الرئيسية
          </Link>
        </p>
      </div>
    </div>
  );
}
