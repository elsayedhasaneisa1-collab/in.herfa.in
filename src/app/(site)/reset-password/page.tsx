import Link from "next/link";
import { ResetPasswordForm } from "@/components/password-recovery-forms";
import { Mark } from "@/components/icons";

export const metadata = { title: "تعيين كلمة السر", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";

  return (
    <section className="shell grid place-items-center py-14">
      <div className="card w-full max-w-md p-7">
        <div className="flex items-center gap-3">
          <Mark size={44} />
          <h1 className="text-2xl">تعيين كلمة سر جديدة</h1>
        </div>
        <div className="mt-6">
          {token ? (
            <ResetPasswordForm token={token} />
          ) : (
            <div className="rounded-xl bg-clay/10 p-4 text-sm text-clay">
              الرابط غير صالح. اطلب رابطًا جديدًا من{" "}
              <Link href="/forgot-password" className="font-bold underline">
                صفحة الاستعادة
              </Link>
              .
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
