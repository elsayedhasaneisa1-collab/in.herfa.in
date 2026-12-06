"use client";

import brand from "@/config/brand.json";
import Link from "next/link";
import { useActionState, useState } from "react";
import { joinAction, type AuthState } from "@/app/actions/auth";
import { BusinessCard, DEFAULT_CARD_STYLE } from "@/components/business-card";
import { Icon } from "@/components/icons";
import { CARD_FONTS, CARD_ICONS, CARD_PALETTES, CARD_PATTERNS, CARD_TEMPLATES, CRAFTS, CITIES } from "@/lib/design";

const STEPS = [
  { key: "account", label: "بيانات الحساب", icon: "idcard" },
  { key: "craft", label: "بيانات الحرفة", icon: "tools" },
  { key: "plan", label: "الاشتراك", icon: "crown" },
  { key: "card", label: "تصميم البطاقة", icon: "palette" },
];

type PlanLite = {
  id: number;
  name: string;
  slug: string;
  price: number;
  period: string;
  tagline: string;
  badge: string;
  accent: string;
  features: string[];
};

export function JoinWizard({
  plans,
  defaultPlan,
}: {
  plans: PlanLite[];
  defaultPlan: string;
}) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(joinAction, {});
  const [step, setStep] = useState(0);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [craft, setCraft] = useState("");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [years, setYears] = useState("0");
  const [priceFrom, setPriceFrom] = useState("0");
  const [bio, setBio] = useState("");
  const [description, setDescription] = useState("");
  const [plan, setPlan] = useState(defaultPlan || plans[0]?.slug || "starter");
  const [template, setTemplate] = useState<string>(DEFAULT_CARD_STYLE.template);
  const [paletteKey, setPaletteKey] = useState<string>(CARD_PALETTES[0].key);
  const [font, setFont] = useState<string>(DEFAULT_CARD_STYLE.font);
  const [pattern, setPattern] = useState<string>(DEFAULT_CARD_STYLE.pattern);
  const [icon, setIcon] = useState<string>(DEFAULT_CARD_STYLE.icon);
  const [tagline, setTagline] = useState("");

  const palette = CARD_PALETTES.find((p) => p.key === paletteKey) ?? CARD_PALETTES[0];
  const selectedPlan = plans.find((p) => p.slug === plan) ?? plans[0];

  const cardData = {
    name: name || "اسمك هنا",
    craft: craft || "الحرفة",
    city: city || "المدينة",
    area,
    phone: phone || "01000000000",
    bio: bio || "جمله بسيطة عن شغلك وخبرتك.",
    avatarUrl: brand.emblem,
    ratingTenths: 0,
    reviewsCount: 0,
    jobsDone: 0,
    slug: "your-name",
    planName: selectedPlan?.name,
    planBadge: selectedPlan?.badge,
  };

  const cardStyle = {
    ...DEFAULT_CARD_STYLE,
    template,
    bgStart: palette.bgStart,
    bgEnd: palette.bgEnd,
    accent: palette.accent,
    textColor: palette.text,
    font,
    pattern,
    icon,
    tagline,
  };

  const canContinue = (() => {
    if (step === 0) return name && email && phone && password.length >= 8;
    if (step === 1) return craft && city;
    return true;
  })();

  return (
    <form action={formAction} onSubmit={e=>{if(step!==STEPS.length-1)e.preventDefault()}} className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <ol className="flex flex-wrap items-center gap-2">
          {STEPS.map((item, index) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => index <= step && setStep(index)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  index === step
                    ? "border-ink bg-ink text-sand"
                    : index < step
                      ? "border-clay/40 bg-clay/10 text-clay"
                      : "border-ink/12 text-ink-3"
                }`}
              >
                <Icon name={item.icon} className="size-3.5" />
                {item.label}
              </button>
            </li>
          ))}
        </ol>

        {/* step 1 */}
        <section className={`card mt-6 space-y-4 p-6 sm:p-8 ${step === 0 ? "block" : "hidden"}`}>
          <h2 className="text-2xl">بيانات الحساب</h2>
          <p className="text-sm text-ink-3">دي بيانات الدخول بتاعتك، وبتستخدمها في كل مرة تدخل.</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">
                الاسم بالكامل
              </label>
              <input
                id="name"
                name="name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="أحمد فتحي"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                رقم الواتساب
              </label>
              <input
                id="phone"
                name="phone"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010xxxxxxxx"
                dir="ltr"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="email">
                الإيميل
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                dir="ltr"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                كلمة السر
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 حروف على الأقل"
                dir="ltr"
                required
              />
            </div>
          </div>
        </section>

        {/* step 2 */}
        <section className={`card mt-6 space-y-4 p-6 sm:p-8 ${step === 1 ? "block" : "hidden"}`}>
          <h2 className="text-2xl">بيانات الحرفة</h2>
          <p className="text-sm text-ink-3">كل ما الوصف دقيق، كل ما الطلبات اللي جايالك أحسن.</p>

          <div className="flex flex-wrap gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink/15 px-3 py-2 text-sm">
              <input type="radio" name="accountType" value="individual" defaultChecked className="accent-clay" />
              حرفي مستقل
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink/15 px-3 py-2 text-sm">
              <input type="radio" name="accountType" value="company" className="accent-clay" />
              شركة أو مؤسسة صيانة
            </label>
          </div>

          <label className="flex items-start gap-2 rounded-xl border border-ink/15 bg-sand-2 p-3 text-sm">
            <input type="checkbox" name="locationConsent" defaultChecked className="mt-1 size-4 accent-clay" />
            <span>
              <span className="block font-semibold">أوافق على استخدام موقع عملي التقريبي في «حرفيين بالقرب منك»</span>
              <span className="text-xs text-ink-3">
                للعامة تظهر منطقتك التقريبية فقط، وتقدر تحدد موقعك يدوياً على الخريطة أو توقف ظهورك من لوحتك في أي وقت.
              </span>
            </span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="craft">
                إيه حرفتك؟
              </label>
              <select
                id="craft"
                name="craft"
                className="input"
                value={craft}
                onChange={(e) => setCraft(e.target.value)}
                required
              >
                <option value="">اختار الحرفة</option>
                {CRAFTS.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="city">
                المدينة
              </label>
              <select
                id="city"
                name="city"
                className="input"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              >
                <option value="">اختار المدينة</option>
                {[...new Set(CITIES)].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="area">
                المنطقة / العنوان بالتفصيل
              </label>
              <input
                id="area"
                name="area"
                className="input"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="مدينة نصر — شارع عباس العقاد"
              />
            </div>
            <div>
              <label className="label" htmlFor="yearsExperience">
                سنين الخبرة
              </label>
              <input
                id="yearsExperience"
                name="yearsExperience"
                type="number"
                min={0}
                max={60}
                className="input"
                value={years}
                onChange={(e) => setYears(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="priceFrom">
                السعر يبدأ من (ج.م)
              </label>
              <input
                id="priceFrom"
                name="priceFrom"
                type="number"
                min={0}
                className="input"
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="bio">
              سطر واحد يوصفك
            </label>
            <input
              id="bio"
              name="bio"
              className="input"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="نجار أثاث خبرة 12 سنة، تشطيب وتسليم في الموعد"
            />
          </div>

          <div>
            <label className="label" htmlFor="description">
              وصف تفصيلي لشغلك
            </label>
            <textarea
              id="description"
              name="description"
              className="input min-h-32 resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اشتغل بأفضل الخامات، بشغل مضمون وضمان سنة على التركيب…"
            />
          </div>
        </section>

        {/* step 3 */}
        <section className={`card mt-6 space-y-4 p-6 sm:p-8 ${step === 2 ? "block" : "hidden"}`}>
          <p className="rounded-xl bg-clay/5 p-3 text-sm">حسابك بيبدأ مجاناً بعد المراجعة. تقدر تفعّل باقة مدفوعة بعد قبول الحساب وإتمام الدفع.</p>
          <h2 className="text-2xl">اختار اشتراكك</h2>
          <p className="text-sm text-ink-3">
            تقدر تغيّره في أي وقت من لوحة التحكم، والخطط دي بيديرها مالك المنصة.
          </p>
          <input type="hidden" name="plan" value={plan} />
          <div className="space-y-3">
            {plans.map((item) => (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-4 rounded-2xl border-2 p-4 transition-colors ${
                  plan === item.slug ? "border-clay bg-clay/5" : "border-ink/10 hover:border-ink/25"
                }`}
              >
                <input
                  type="radio"
                  name="planChoice"
                  value={item.slug}
                  checked={plan === item.slug}
                  onChange={() => setPlan(item.slug)}
                  className="mt-1.5 size-4 accent-clay"
                />
                <span className="flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg">{item.name}</span>
                    {item.badge ? (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ background: item.accent, color: "#fff" }}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                    <span className="ms-auto font-display text-lg">
                      {item.price === 0 ? "مجاناً" : `${item.price} ج.م / ${item.period === "year" ? "سنة" : "شهر"}`}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-ink-3">{item.tagline}</span>
                  <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
                    {item.features.slice(0, 4).map((feature) => (
                      <span key={feature} className="flex items-center gap-1">
                        <Icon name="check" className="size-3.5 text-clay" strokeWidth={2.6} />
                        {feature}
                      </span>
                    ))}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        {/* step 4 */}
        <section className={`card mt-6 space-y-5 p-6 sm:p-8 ${step === 3 ? "block" : "hidden"}`}>
          <h2 className="text-2xl">صمّم بطاقتك</h2>
          <p className="text-sm text-ink-3">
            الألوان، الخط، الأيقونة والنقشة — كله من اختيارك. تقدر تغيّرها في أي وقت بعدين.
          </p>

          <input type="hidden" name="template" value={template} />
          <input type="hidden" name="palette" value={paletteKey} />
          <input type="hidden" name="font" value={font} />
          <input type="hidden" name="pattern" value={pattern} />
          <input type="hidden" name="icon" value={icon} />

          <div>
            <span className="label">القالب</span>
            <div className="flex flex-wrap gap-2">
              {CARD_TEMPLATES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTemplate(item.key)}
                  className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                    template === item.key ? "border-clay bg-clay/10 text-clay" : "border-ink/12"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label">الألوان</span>
            <div className="flex flex-wrap gap-2">
              {CARD_PALETTES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setPaletteKey(item.key)}
                  className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                    paletteKey === item.key ? "border-clay bg-clay/10" : "border-ink/12"
                  }`}
                >
                  <span
                    className="size-5 rounded-full border border-ink/15"
                    style={{ background: `linear-gradient(135deg, ${item.bgStart}, ${item.accent})` }}
                  />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label">الخط</span>
            <div className="flex flex-wrap gap-2">
              {CARD_FONTS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFont(item.key)}
                  style={{ fontFamily: item.family }}
                  className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                    font === item.key ? "border-clay bg-clay/10 text-clay" : "border-ink/12"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <span className="label">الأيقونة</span>
              <div className="grid grid-cols-6 gap-2">
                {CARD_ICONS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    title={item.label}
                    onClick={() => setIcon(item.key)}
                    className={`grid aspect-square place-items-center rounded-xl border-2 transition-colors ${
                      icon === item.key ? "border-clay bg-clay/10 text-clay" : "border-ink/12"
                    }`}
                  >
                    <Icon name={item.key} className="size-5" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">النقشة</span>
              <div className="grid grid-cols-2 gap-2">
                {CARD_PATTERNS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPattern(item.key)}
                    className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                      pattern === item.key ? "border-clay bg-clay/10 text-clay" : "border-ink/12"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="tagline">
              جملة على البطاقة
            </label>
            <input
              id="tagline"
              name="tagline"
              className="input"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="تشطيب نضيف… وضمان سنة"
            />
          </div>
        </section>

        {state.error ? (
          <p className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm font-medium text-clay">{state.error}</p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {step > 0 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="btn btn-outline">
              <Icon name="arrowRight" className="size-4" />
              رجوع
            </button>
          ) : null}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              key="advance-step"
              onClick={e => { e.preventDefault(); if(canContinue)setStep(s=>s+1); }}
              disabled={!canContinue}
              className="btn btn-primary disabled:opacity-40"
            >
              التالي
              <Icon name="arrowLeft" className="size-4" />
            </button>
          ) : (
            <button key="submit-account" type="submit" disabled={pending} className="btn btn-clay disabled:opacity-70">
              <Icon name="check" className="size-4" strokeWidth={2.4} />
              {pending ? "جاري إنشاء حسابك..." : "إرسال الحساب للمراجعة"}
            </button>
          )}

          <span className="text-xs text-ink-3">بتسجيلك أنت توافق على شروط الاستخدام وسياسة الخصوصية.</span>
        </div>

        <p className="mt-4 text-sm text-ink-3">
          عندك حساب بالفعل؟{" "}
          <Link href="/login" className="font-semibold text-clay underline-offset-4 hover:underline">
            سجّل دخول
          </Link>
        </p>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">معاينة البطاقة</h2>
            <span className="chip text-[11px]">تتحدث مع كل اختيار</span>
          </div>
          <div className="mt-5">
            <BusinessCard data={cardData} style={cardStyle} />
          </div>
          <p className="mt-4 text-xs leading-6 text-ink-3">
            دي معاينة تقريبية. بعد التسجيل هتقدر تتحكم في الألوان والخط والأيقونة وتزّلها PNG بجودة
            عالية لمقاسات بوست ومربع وستوري.
          </p>
        </div>
      </aside>
    </form>
  );
}
