import Link from "next/link";
import { ForgotPasswordForm } from "@/components/password-recovery-forms";
import { Icon, Mark } from "@/components/icons";

export const metadata = { title: "استعادة كلمة السر", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <section className="shell grid place-items-center py-14">
      <div className="card w-full max-w-md p-7">
        <div className="flex items-center gap-3">
          <Mark size={44} />
          <div>
            <h1 className="text-2xl">استعادة كلمة السر</h1>
            <p className="text-xs text-ink-3">هنبعتلك رابط لإعادة التعيين</p>
          </div>
        </div>
        <div className="mt-6">
          <ForgotPasswordForm />
        </div>
        <p className="mt-6 text-center text-sm text-ink-3">
          <Link href="/login" className="font-semibold hover:text-clay">
            <Icon name="arrowRight" className="mb-0.5 me-1 inline size-3.5" />
            رجوع لتسجيل الدخول
          </Link>
        </p>
      </div>
    </section>
  );
}
