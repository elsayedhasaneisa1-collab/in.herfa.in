import { redirect } from "next/navigation";
import { getAccess } from "@/lib/guard";
import { DEVELOPER_NAME, DEVELOPER_URL, getFooterSettings, groupsToText } from "@/lib/footer";
import { resetFooterAction, updateContactAction, updateDrawerAction, updateFooterAction } from "@/app/actions/footer";
import { getSettings } from "@/lib/settings";
import { Icon } from "@/components/icons";

export async function FooterSection({ saved }: { saved: boolean }) {
  const access = await getAccess();
  if (!access || access.role !== "owner") redirect("/dashboard?denied=1");
  const [footer, settings] = await Promise.all([getFooterSettings(), getSettings()]);
  const contactFields = [
    { name: "phone", label: "تليفون التواصل", value: settings.phone, placeholder: "01xxxxxxxxx", ltr: true },
    { name: "whatsapp", label: "واتساب (بالكود الدولي)", value: settings.whatsapp, placeholder: "2010xxxxxxxx", ltr: true },
    { name: "email", label: "بريد الدعم", value: settings.email, placeholder: "support@example.com", ltr: true },
    { name: "address", label: "العنوان", value: settings.address, placeholder: "القاهرة، مصر", ltr: false },
    { name: "facebook", label: "فيسبوك", value: settings.facebook, placeholder: "https://facebook.com/…", ltr: true },
    { name: "instagram", label: "انستجرام", value: settings.instagram, placeholder: "https://instagram.com/…", ltr: true },
    { name: "tiktok", label: "تيك توك", value: settings.tiktok, placeholder: "https://tiktok.com/@…", ltr: true },
  ];
  const toggles = [
    ["showLinks", "إظهار أعمدة الروابط", footer.showLinks],
    ["showSocial", "إظهار روابط التواصل الاجتماعي", footer.showSocial],
    ["showThemeToggle", "زر الوضع الليلي", footer.showThemeToggle],
    ["showInstall", "زر تثبيت التطبيق", footer.showInstall],
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold text-clay">للمالك فقط</p>
        <h1 className="mt-1 text-3xl">الفوتر والتواصل</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-2">
          محتوى تذييل الموقع وروابطه يتحكم فيها مالك المنصة وحده. المدراء والمشرفين لا يمكنهم رؤية
          أو تعديل هذه الصفحة.
        </p>
      </div>
      {saved && (
        <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 p-3 text-sm text-emerald-800">
          تم حفظ الفوتر ونشره على الموقع.
        </p>
      )}
      <form action={updateDrawerAction} className="card space-y-4 p-6">
        <div>
          <h2 className="text-xl">القائمة الجانبية (الموبايل)</h2>
          <p className="mt-1 text-xs text-ink-3">اختار الجهة اللي تفتح منها القائمة عند الضغط على زر ☰. الافتراضي من متغير البيئة DRAWER_SIDE.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            ["left", "من الشمال", "تفتح من الجهة اليسرى"],
            ["right", "من اليمين", "تفتح من الجهة اليمنى"],
          ] as const).map(([value, label, hint]) => (
            <label key={value} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-ink/12 bg-[#fffdf8] p-4 transition-colors has-[:checked]:border-clay has-[:checked]:bg-clay/5">
              <input type="radio" name="drawerSide" value={value} defaultChecked={settings.drawerSide === value} className="size-4 accent-clay" />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="text-xs text-ink-3">{hint}</span>
              </span>
            </label>
          ))}
        </div>
        <button type="submit" className="btn btn-primary">
          <Icon name="check" className="size-4" strokeWidth={2.4} />
          حفظ جهة القائمة
        </button>
      </form>

      <form action={updateContactAction} className="card space-y-5 p-6">
        <div>
          <h2 className="text-xl">بيانات التواصل ووسائل السوشيال</h2>
          <p className="mt-1 text-xs text-ink-3">تظهر في الفوتر وصفحات المساعدة. روابط السوشيال لازم تبدأ بـ https. اترك الحقل فاضي لإخفائه.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {contactFields.map((f) => (
            <div key={f.name}>
              <label className="label" htmlFor={`c-${f.name}`}>{f.label}</label>
              <input id={`c-${f.name}`} name={f.name} defaultValue={f.value} placeholder={f.placeholder} className="input" dir={f.ltr ? "ltr" : undefined} />
            </div>
          ))}
        </div>
        <button type="submit" className="btn btn-primary">
          <Icon name="check" className="size-4" strokeWidth={2.4} />
          حفظ بيانات التواصل
        </button>
      </form>

      <form action={updateFooterAction} className="card space-y-5 p-6">
        <h2 className="text-xl">محتوى الفوتر</h2>
        <div>
          <label className="label" htmlFor="f-about">نبذة الفوتر</label>
          <textarea id="f-about" name="about" defaultValue={footer.about} maxLength={400} className="input min-h-20" />
        </div>
        <div>
          <label className="label" htmlFor="f-copy">نص الحقوق (بعد © السنة واسم الموقع)</label>
          <input id="f-copy" name="copyright" defaultValue={footer.copyright} maxLength={160} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="f-groups">أعمدة الروابط</label>
          <textarea id="f-groups" name="groups" defaultValue={groupsToText(footer.groups)} className="input min-h-72 font-mono text-sm" />
          <p className="mt-1 text-xs text-ink-3">
            كل عمود يبدأ بسطر <code dir="ltr"># العنوان</code> ثم سطر لكل رابط بالشكل{" "}
            <code dir="ltr">الاسم | /المسار</code> أو رابط https كامل. حتى ٤ أعمدة × ١٢ رابط.
          </p>
        </div>
        <div className="flex flex-wrap gap-5">
          {toggles.map(([name, label, checked]) => (
            <label key={name} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name={name} defaultChecked={checked} className="size-4 accent-clay" />
              {label}
            </label>
          ))}
        </div>
        <div className="rounded-2xl border border-ink/10 bg-sand-2 p-4 text-sm">
          <p className="font-semibold">حقوق المطوّر (ثابتة ولا يمكن تعديلها)</p>
          <p className="mt-2 font-mono text-xs" dir="ltr">
            &lt;Developed by =&quot;
            <a href={DEVELOPER_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-clay underline">
              {DEVELOPER_NAME}
            </a>
            ™&quot; andPowerd=true/&gt;
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary">
            <Icon name="check" className="size-4" strokeWidth={2.4} />
            حفظ الفوتر
          </button>
          <button type="submit" formAction={resetFooterAction} className="btn btn-outline">
            استعادة الافتراضي
          </button>
        </div>
      </form>
    </div>
  );
}
