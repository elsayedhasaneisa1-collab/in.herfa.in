import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { cachedSettings } from "@/lib/cache";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "كيف تحمي منصة حِرفتي بيانات العملاء والحرفيين.",
};

const SECTIONS = [
  {
    title: "1. البيانات التي نجمعها",
    body: "نجمع أقل قدر لازم من البيانات لتقديم الخدمة: الاسم، رقم الموبايل، المحافظة والمنطقة، التخصص، ووصف المشكلة أو الخدمات والصور التي تختار إرفاقها عند نشر طلب أو تحديث ملفك.",
  },
  {
    title: "2. كيف نستخدم بياناتك",
    body: "تُستخدم البيانات لربط العملاء بأقرب الحرفيين المناسبين، وإرسال عروض الأسعار، ومتابعة حالة الطلبات، وإرسال التنبيهات والإشعارات الخاصة بطلباتك أو عروضك، ومراجعة طلبات التوثيق والبلاغات.",
  },
  {
    title: "3. خصوصية أرقام التواصل في سوق الطلبات",
    body: "في سوق الطلبات المفتوحة، لا يظهر رقم موبايل العميل للجميع؛ يظهر فقط للحرفي الذي يقبل العميل عرضه أو يطلب العميل التواصل معه مباشرة، حفاظاً على خصوصية العملاء.",
  },
  {
    title: "4. الحفاظ على الجلسة والتفضيلات",
    body: "تحتفظ المنصة ببيانات جلستك وتفضيلاتك مثل قائمة المقارنة والحرفيين المحفوظين بشكل آمن لتسهيل تجربتك داخل الموقع دون مشاركتها مع أي أطراف تسويقية خارجية.",
  },
  {
    title: "5. حماية البيانات وأمن الحسابات",
    body: "تُخزن كلمات المرور مشفّرة بالكامل، وتُطبق صلاحيات دقيقة لكل عضو طاقم عمل، مع إجراءات حماية ضد الطلبات الآلية والمحاولات المتكررة للحفاظ على استقرار الخدمة وسلامة بياناتك.",
  },
  {
    title: "6. مدة الاحتفاظ بالبيانات وحقوقك",
    body: "نحتفظ ببيانات الحساب طوال فترة نشاطه. يمكنك تعديل بياناتك في أي وقت أو طلب حذف حسابك وبياناتك الشخصية من خلال فريق الدعم ليتم تنفيذ الطلب خلال 30 يوم عمل.",
  },
  {
    title: "7. التحديثات والتواصل",
    body: "قد نقوم بتحديث سياسة الخصوصية من وقت لآخر مع توضيح تاريخ آخر تحديث في أعلى هذه الصفحة. لأي استفسار متعلق بالخصوصية تواصل معنا عبر البريد الإلكتروني أو الواتساب.",
  },
];

export default async function PrivacyPage() {
  const settings = await cachedSettings();

  return (
    <section className="shell py-14">
      <div className="mx-auto max-w-3xl">
        <span className="eyebrow">قانوني</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">سياسة الخصوصية</h1>
        <p className="mt-3 text-ink-3">
          آخر تحديث: {settings.privacyUpdatedAt} • منصة {settings.siteName}
        </p>

        <div className="card mt-8 p-6 sm:p-8">
          <div className="flex items-start gap-3 rounded-2xl bg-sand-2 p-4 text-sm leading-7 text-ink-2">
            <Icon name="lock" className="mt-1 size-5 shrink-0 text-clay" />
            <p>
              باختصار: بياناتك في {settings.siteName} هدفها توصيلك بالخدمة المناسبة وحماية تعاملاتك،
              ولا نبيع بيانات العملاء أو الحرفيين لأي جهة خارجية.
            </p>
          </div>

          <div className="mt-8 space-y-8">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <h2 className="text-xl">{section.title}</h2>
                <p className="mt-3 leading-9 text-ink-2">{section.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-ink/10 bg-[#fffdf8] p-5">
            <p className="font-semibold">بريد الدعم</p>
            <a href={`mailto:${settings.email}`} className="mt-1 block text-sm text-clay">
              {settings.email}
            </a>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-[#fffdf8] p-5">
            <p className="font-semibold">واتساب</p>
            <a href={`tel:${settings.phone}`} dir="ltr" className="mt-1 block text-sm text-clay">
              {settings.phone}
            </a>
          </div>
        </div>

        <p className="mt-6 text-sm text-ink-3">
          اقرأ كمان{" "}
          <Link href="/terms" className="font-semibold text-clay underline-offset-4 hover:underline">
            شروط الاستخدام
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
