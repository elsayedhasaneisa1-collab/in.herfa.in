import { Mark } from "@/components/icons";

export default function Loading() {
  return (
    <section className="shell py-10">
      <div className="flex items-center gap-3">
        <Mark size={36} className="animate-pulse" />
        <div className="h-4 w-40 animate-pulse rounded-full bg-ink/10" />
      </div>
      <div className="mt-6 h-9 w-64 animate-pulse rounded-xl bg-ink/10" />
      <div className="card mt-6 grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-11 animate-pulse rounded-xl bg-ink/8" style={{ animationDelay: `${i * 80}ms` }} />
        ))}
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="h-40 animate-pulse bg-ink/8" />
            <div className="space-y-3 p-5">
              <div className="h-4 w-2/3 animate-pulse rounded-full bg-ink/10" />
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-ink/8" />
              <div className="h-3 w-full animate-pulse rounded-full bg-ink/8" />
              <div className="h-9 w-full animate-pulse rounded-xl bg-ink/10" />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-ink-3">بندوّر على أقرب الحرفيين ليك…</p>
    </section>
  );
}
