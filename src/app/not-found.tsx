import Link from "next/link";
import { Icon } from "@/components/icons";
import { StatePage } from "@/components/state-page";
import { CRAFTS } from "@/lib/design";

export const metadata = { title: "الصفحة غير موجودة", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <StatePage
      image="/images/states/404.png"
      imageAlt="حرفي بيدوّر بعدسة مكبّرة على صفحة مش موجودة"
      badge="خطأ 404"
      title={
        <>
          الصفحة دي <span className="text-clay">لسه تحت الإنشاء</span>… أو مش موجودة
        </>
      }
      description="يمكن الرابط قديم أو اتكتب غلط. بس متقلقش، أمهر الحرفيين لسه مستنيينك — دوّر على اللي محتاجه من هنا."
      actions={
        <>
          <Link href="/" className="btn btn-primary">
            <Icon name="home" className="size-4" />
            الرئيسية
          </Link>
          <Link href="/craftsmen" className="btn btn-outline">
            <Icon name="search" className="size-4" />
            تصفّح الحرفيين
          </Link>
        </>
      }
      footnote={
        <>
          محتاج مساعدة؟{" "}
          <Link href="/help" className="font-semibold text-ink underline-offset-4 hover:underline">
            مركز المساعدة
          </Link>
        </>
      }
    >
      <form action="/craftsmen" method="get" role="search" className="mx-auto w-full max-w-xl lg:mx-0">
        <label htmlFor="nf-q" className="sr-only">
          ابحث عن حرفي
        </label>
        <div className="flex items-center gap-2 rounded-2xl border border-ink/15 bg-[#fffdf8] p-1.5 shadow-soft focus-within:border-clay">
          <Icon name="search" className="mr-2 size-5 shrink-0 text-ink-3" />
          <input
            id="nf-q"
            name="q"
            placeholder="ابحث: نجار، سباك، تسريب مياه…"
            size={1}
            className="w-full min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-ink-3"
          />
          <button type="submit" className="btn btn-clay shrink-0 px-4 py-2 text-sm">
            ابحث
          </button>
        </div>
      </form>
      <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
        {CRAFTS.slice(0, 6).map((craft) => (
          <Link
            key={craft.key}
            href={`/craftsmen?craft=${encodeURIComponent(craft.key)}`}
            className="chip gap-1.5 transition-colors hover:border-clay hover:text-clay"
          >
            <Icon name={craft.icon} className="size-3.5" />
            {craft.label}
          </Link>
        ))}
      </div>
    </StatePage>
  );
}
