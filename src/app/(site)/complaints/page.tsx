import type { Metadata } from "next";
import { ComplaintForm } from "@/components/store-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "الشكاوى والاقتراحات",
  description: "ابعت شكوتك أو اقتراحك لإدارة حِرفتي مباشرة.",
  alternates: { canonical: "/complaints" },
};

export default async function ComplaintsPage() {
  const user = await getCurrentUser();
  return (
    <section className="shell max-w-3xl py-10">
      <h1 className="text-4xl">الشكاوى والاقتراحات</h1>
      <p className="mt-2 leading-8 text-ink-2">رسالتك بتوصل لإدارة المنصة مباشرة. الشكاوى بتتراجع في أسرع وقت، والاقتراحات بتساعدنا نطوّر حِرفتي.</p>
      <div className="relative mt-6">
        <ComplaintForm signedIn={Boolean(user)} />
      </div>
    </section>
  );
}
