import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { CraftsmanCard } from "@/components/craftsman-card";
import { Icon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { getSavedCraftsmen } from "@/lib/safe-data";

export const metadata: Metadata = {
  title: "المفضلة",
  description: "الحرفيون الذين قمت بحفظهم للرجوع إليهم والمقارنة.",
};

export default async function FavoritesPage() {
  const [user, jar] = await Promise.all([getCurrentUser(), cookies()]);
  const visitorKey = jar.get("hirfa_visitor")?.value;
  const saved = await getSavedCraftsmen(user?.id ?? null, visitorKey);

  return (
    <section className="shell py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">الحفظ والمفضلة</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">الحرفيون المفضلون</h1>
          <p className="mt-2 text-ink-2">
            كل الحرفيين اللي حفظتهم تقدر تراجعهم هنا أو تقارن بينهم بضغطة.
          </p>
        </div>
        {saved.length > 1 ? (
          <Link
            href={`/compare?slugs=${saved.slice(0, 4).map((c) => encodeURIComponent(c.slug)).join(",")}`}
            className="btn btn-primary"
          >
            <Icon name="scale" className="size-4" />
            قارن بين المفضلين
          </Link>
        ) : null}
      </div>

      {saved.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((craftsman) => (
            <CraftsmanCard key={craftsman.id} craftsman={craftsman} />
          ))}
        </div>
      ) : (
        <div className="card mt-10 p-12 text-center">
          <Icon name="heart" className="mx-auto size-10 text-ink/25" />
          <h2 className="mt-4 text-2xl">مفيش حرفيين في المفضلة لسه</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-2">
            ادخل صفحة أي حرفي واضغط «احفظ» عشان تلاقيه هنا بسهولة في أي وقت.
          </p>
          <Link href="/craftsmen" className="btn btn-clay mt-6">
            تصفح الحرفيين
          </Link>
        </div>
      )}
    </section>
  );
}
