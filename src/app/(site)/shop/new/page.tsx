import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductForm } from "@/components/store-forms";
import { getCurrentUser } from "@/lib/auth";
import { CRAFTS, GOVERNORATES_SEED } from "@/lib/design";
import { getStoreSettings } from "@/lib/store";

export const metadata: Metadata = { title: "انشر منتج", robots: { index: false, follow: false } };

export default async function NewProductPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/shop");
  const settings = await getStoreSettings();
  return (
    <section className="shell max-w-3xl py-10">
      <h1 className="text-3xl">انشر منتج للبيع</h1>
      <p className="mt-2 text-ink-2">صوّر منتجك من الموبايل، اكتب السعر والتفاصيل، وهيظهر في المتجر لكل الزوار.</p>
      <div className="mt-6">
        <ProductForm
          maxImages={settings.maxImages}
          commissionPercent={settings.commissionPercent}
          categories={CRAFTS.map((c) => c.key)}
          cities={GOVERNORATES_SEED.map((g) => g.governorate)}
        />
      </div>
    </section>
  );
}
