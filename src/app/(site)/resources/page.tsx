import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Download, FileCode2, ShieldCheck } from "lucide-react";
import brand from "@/config/brand.json";
export const metadata = {
  title: "ملفات الهوية والتشغيل",
  robots: { index: false, follow: false },
};
const files = [
  {
    file: "full-setup.sql",
    title: "الإعداد الكامل (موصى به)",
    note: "ملف واحد: ينشئ كل الجداول ويضيف أي عمود ناقص في قاعدة قديمة ويحذف بيانات العرض ويفعّل الحماية. آمن لإعادة التشغيل.",
  },
  {
    file: "schema.sql",
    title: "مخطط قاعدة البيانات",
    note: "إنشاء الجداول والفهارس والعلاقات، أو ترقية المخطط القديم دون حذف الحسابات.",
  },
  {
    file: "remove-demo.sql",
    title: "إزالة بيانات العرض",
    note: "يطابق بصمات الحرفيين التجريبيين المحددة. لا يحذف حساباً حقيقياً لمجرد تشابه الاسم.",
  },
  {
    file: "reset-owner-password.sql",
    title: "إعادة تعيين كلمة مرور المالك",
    note: "لو نسيت كلمة المرور: اكتب بريد المالك وكلمة مرور جديدة في آخر سطر وشغّل الملف.",
  },
  {
    file: "create-owner.sql",
    title: "إنشاء المالك الأول",
    note: "عدّل البريد في آخر سطر وشغّل الملف؛ احفظ كلمة المرور العشوائية التي تظهر في النتيجة.",
  },
  {
    file: "add-owner.sql",
    title: "إضافة مالك إضافي",
    note: "أضف أكثر من مالك للمنصة (من Supabase فقط): اكتب البريد والاسم في آخر سطر وشغّل الملف.",
  },
  {
    file: "remove-owner.sql",
    title: "سحب صلاحية مالك",
    note: "يحوّل مالكاً إلى حساب عادي ويرفض لو هو آخر مالك نشط.",
  },
];
export default function Resources() {
  return (
    <section className="resource-shell editorial-shell">
      <div className="section-kicker">
        <i />
        مكتبة المنصة
      </div>
      <h1>ملفات حِرفتي</h1>
      <p className="resource-intro">
        الهوية الرسمية وملفات إعداد الموقع، جاهزة للتحميل.
      </p>
      <div className="resource-columns">
        <article className="resource-panel">
          <div className="resource-preview">
            <Image
              unoptimized
              src={brand.share}
              width={1200}
              height={630}
              alt="معاينة بطاقة مشاركة حِرفتي الرسمية"
            />
          </div>
          <div className="resource-body">
            <small dir="ltr">OPEN GRAPH · 1200 × 630</small>
            <h2>بطاقة مشاركة الموقع</h2>
            <p>
              ملف PNG المستخدم في معاينات الروابط. لكل حرفي مُفعّل بطاقة منفصلة
              باسمه وصورته وتخصصه.
            </p>
            <a
              className="all-crafts"
              href={brand.share}
              download="hirfati-social-cover.png"
            >
              <Download size={16} />
              تحميل البطاقة
            </a>
          </div>
        </article>
        <article className="resource-panel">
          <div className="resource-icon-display">
            <Image
              src={brand.appIcon}
              unoptimized
              width={124}
              height={124}
              alt="أيقونة تطبيق حِرفتي"
            />
            <Image
              src={brand.emblem}
              unoptimized
              width={130}
              height={130}
              alt="شعار أهل الصنعة"
            />
          </div>
          <div className="resource-body">
            <small dir="ltr">BRAND ASSETS · PNG</small>
            <h2>الأيقونة والشعار</h2>
            <p>
              نسخ واضحة للهواتف والمتصفحات، مع مساحة آمنة لأيقونات Android
              القابلة للقص.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`${brand.base}/icon-512.png`}
                className="all-crafts"
                download="hirfati-app.png"
              >
                <Download size={16} />
                أيقونة التطبيق
              </a>
              <a
                href={brand.emblem}
                className="all-crafts"
                download="hirfati-emblem.png"
              >
                <Download size={16} />
                شعار المجتمع
              </a>
            </div>
          </div>
        </article>
      </div>
      <section id="database" className="sql-library">
        <div className="section-kicker">
          <i />
          لإدارة الموقع
        </div>
        <h2>ملفات SQL</h2>
        <p className="resource-intro">
          خد نسخة احتياطية لو القاعدة فيها بيانات، ثم نفّذ الملفات بالترتيب في
          SQL Editor. التنزيل هنا لا ينفّذ أي أمر.
        </p>
        <div className="sql-file-list">
          {files.map((f, i) => (
            <article key={f.file}>
              <span className="sql-file-icon">
                <FileCode2 size={23} />
              </span>
              <div>
                <strong>
                  {i + 1}. {f.title}
                </strong>
                <span dir="ltr">{f.file}</span>
                <p>{f.note}</p>
              </div>
              <a
                href={`/api/resources/${f.file}`}
                className="all-crafts"
                download={f.file}
                aria-label={`تحميل ${f.title}`}
              >
                <Download size={15} />
                تحميل
              </a>
            </article>
          ))}
        </div>
        <p className="resource-note">
          <ShieldCheck size={17} />
          لا توجد كلمة مرور افتراضية. ملف إضافة المالك لا يستبدل مالكاً موجوداً.
        </p>
      </section>
      <Link href="/" className="all-crafts">
        الرجوع للرئيسية <ArrowLeft size={16} />
      </Link>
    </section>
  );
}
