export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-56 animate-pulse rounded-xl bg-ink/10" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card space-y-3 p-5">
            <div className="h-3 w-24 animate-pulse rounded-full bg-ink/10" />
            <div className="h-7 w-16 animate-pulse rounded-lg bg-ink/12" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card h-72 animate-pulse bg-ink/6" />
        <div className="card h-72 animate-pulse bg-ink/6" />
      </div>
      <p className="text-center text-sm text-ink-3">بنجهّز لوحة التحكم…</p>
    </div>
  );
}
