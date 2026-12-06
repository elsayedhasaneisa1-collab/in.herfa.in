import { redirect } from "next/navigation";
import { getAccess } from "@/lib/guard";
import { DEVELOPER_NAME, DEVELOPER_URL, getFooterSettings, groupsToText } from "@/lib/footer";
import { resetFooterAction, updateFooterAction } from "@/app/actions/footer";
import { Icon } from "@/components/icons";

export async function FooterSection({ saved }: { saved: boolean }) {
  const access = await getAccess();
  if (!access || access.role !== "owner") redirect("/dashboard?denied=1");
  const footer = await getFooterSettings();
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
        <h1 className="mt-1 text-3xl">التحكم في الفوتر</h1>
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
      <form action={updateFooterAction} className="card space-y-5 p-6">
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
