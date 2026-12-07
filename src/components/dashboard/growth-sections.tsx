import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, plans } from "@/db/schema";
import { Icon } from "@/components/icons";
import {
  AmbassadorForm,
  AmbassadorRemove,
  ClaimReferral,
  CourseForm,
  CustomerDelete,
  CustomerForm,
  InteractionForm,
  InventoryDelete,
  InventoryForm,
  LedgerForm,
  LessonComplete,
  RefreshBadges,
  ReferralReward,
  ReminderComplete,
  ReminderForm,
  StockAdjust,
} from "@/components/growth-forms";
import {
  ambassadorOf,
  listAchievements,
  listAmbassadors,
  listCourses,
  getCourse,
  getProgress,
  crmSummary,
  listCustomers,
  customerDetail,
  listInventory,
  listLedger,
  listAmbassadors as ambassadors,
  myReferrals,
  professionalKpis,
  referralCode,
  referralLeaderboard,
} from "@/lib/growth";
import { craftBenchmark, ledgerSummary, viewsThisMonth } from "@/lib/limits";
import { getCurrentUser } from "@/lib/auth";
import { getAccess, requirePermission, workspaceCraftsmanId } from "@/lib/guard";
import { CRAFTS } from "@/lib/design";
import { formatDate, timeAgo } from "@/lib/utils";

async function entitlement(craftsmanId: number) {
  const [row] = await db
    .select({ crm: plans.crm, inventory: plans.inventory, academy: plans.academy })
    .from(craftsmen)
    .leftJoin(plans, eq(plans.id, craftsmen.planId))
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  return { crm: !!row?.crm, inventory: !!row?.inventory, academy: row?.academy !== false };
}

function NotEntitled({ title, hint, upgrade = true }: { title: string; hint: string; upgrade?: boolean }) {
  return (
    <div className="card space-y-3 p-8 text-center">
      <Icon name="lock" className="mx-auto size-8 text-ink/25" />
      <h1 className="text-2xl">{title}</h1>
      <p className="mx-auto max-w-prose text-sm leading-7 text-ink-2">{hint}</p>
      {upgrade ? (
        <Link href="/dashboard/subscription" className="btn btn-clay px-4 py-2.5 text-sm">
          <Icon name="crown" className="size-4" />
          رقّي باقتك
        </Link>
      ) : (
        <Link href="/dashboard" className="btn btn-outline px-4 py-2.5 text-sm">
          رجوع لنظرة عامة
        </Link>
      )}
    </div>
  );
}

/* --------------------------------- CRM --------------------------------- */

export async function CrmSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return <NotEntitled title="دفتر العملاء للحرفيين" hint="فعّل ملفك الحرفي الأول عشان تستخدم دفتر عملائك."  upgrade={false} />;
  const ent = await entitlement(craftsmanId);
  if (!ent.crm)
    return (
      <NotEntitled
        title="دفتر العملاء غير متاح في باقتك"
        hint="سجّل عملاءك وتعاملاتك ومواعيد الصيانة ومستحقاتهم في مكان خاص بك وحدك. المالك بيحدد الباقة اللي بتفتح الميزة دي."
      />
    );

  const [customers, summary] = await Promise.all([listCustomers(craftsmanId), crmSummary(craftsmanId)]);
  const details = await Promise.all(customers.slice(0, 12).map((c) => customerDetail(craftsmanId, c.id)));
  const simple = customers.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">دفتر العملاء</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          بياناتك خاصة تماماً — مفيش أي عميل أو ملاحظة بتظهر لأي حد تاني ولا في أي صفحة عامة.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "عملاء", value: summary.customers },
          { label: "مستحقات (ج.م)", value: summary.due },
          { label: "مواعيد قادمة", value: summary.upcoming },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-ink-3">{s.label}</p>
            <p className="stat-num text-2xl tabular-nums">{s.value.toLocaleString("ar-EG-u-nu-latn")}</p>
          </div>
        ))}
      </div>

      <CustomerForm customers={simple} />
      {simple.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <InteractionForm customers={simple} />
          <ReminderForm customers={simple} />
        </div>
      ) : null}

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">العملاء والتعاملات</h2>
          <span className="chip text-micro tabular-nums">{customers.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {customers.map((customer, index) => {
            const detail = details[index];
            return (
              <li key={customer.id} className="min-w-0 space-y-3 p-4">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{customer.name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink-3">
                      {customer.phone ? <span dir="ltr">{customer.phone}</span> : null}
                      {customer.city ? <span>{customer.city}</span> : null}
                      <span className="tabular-nums">مستحق: {customer.totalDue.toLocaleString("ar-EG-u-nu-latn")} ج.م</span>
                      <span>أُضيف {formatDate(customer.createdAt)}</span>
                    </p>
                    {customer.notes ? <p className="mt-1 text-sm leading-7 text-ink-2">{customer.notes}</p> : null}
                  </div>
                  <CustomerDelete id={customer.id} name={customer.name} />
                </div>

                {detail?.interactions.length ? (
                  <ul className="space-y-1 rounded-xl bg-sand-2 p-3 text-micro text-ink-2">
                    {detail.interactions.map((row) => (
                      <li key={row.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 truncate">
                          {row.kind === "payment" ? "دفعة" : row.kind === "call" ? "اتصال" : row.kind === "visit" ? "زيارة" : row.kind === "job" ? "شغل" : "ملاحظة"} — {row.summary}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {row.amount ? `${row.amount.toLocaleString("ar-EG-u-nu-latn")} ج.م • ` : ""}
                          {timeAgo(row.happenedAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {detail?.reminders.length ? (
                  <ul className="space-y-1 rounded-xl border border-ink/10 p-3 text-micro">
                    {detail.reminders.map((reminder) => (
                      <li key={reminder.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 truncate">
                          {reminder.title} • {formatDate(reminder.dueAt)}
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="chip text-micro">{reminder.status === "done" ? "مقفول" : "قادم"}</span>
                          {reminder.status === "pending" ? <ReminderComplete id={reminder.id} /> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
          {!customers.length ? <li className="p-8 text-center text-sm text-ink-3">الدفتر فاضي — أضف أول عميل من الفورم فوق.</li> : null}
        </ul>
      </section>
    </div>
  );
}

/* --------------------------- Inventory & money --------------------------- */

export async function InventorySection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return <NotEntitled title="الحسابات والمخزون للحرفيين" hint="فعّل ملفك الحرفي الأول."  upgrade={false} />;
  const ent = await entitlement(craftsmanId);
  if (!ent.inventory)
    return (
      <NotEntitled
        title="الحسابات والمخزون غير متاح في باقتك"
        hint="سجّل إيراداتك ومصروفاتك وخاماتك وتابع المخزون والتنبيهات — المالك بيحدد الباقة اللي بتفتح الميزة."
      />
    );

  const [items, ledger, money] = await Promise.all([listInventory(craftsmanId), listLedger(craftsmanId), ledgerSummary(craftsmanId)]);
  const low = items.filter((item) => item.quantity <= item.lowAt);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">الحسابات والمخزون</h1>
        <p className="mt-2 max-w-prose text-ink-2">أرقامك المالية ومخزونك — خاصة بحسابك ولا تظهر لأي مستخدم آخر.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "إيرادات (٩٠ يوم)", value: money.income, tone: "text-olive" },
          { label: "مصروفات (٩٠ يوم)", value: money.expense, tone: "text-clay" },
          { label: "صافي الربح", value: money.profit, tone: "text-ink" },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-ink-3">{s.label}</p>
            <p className={`stat-num text-2xl tabular-nums ${s.tone}`}>{s.value.toLocaleString("ar-EG-u-nu-latn")} ج.م</p>
          </div>
        ))}
      </div>

      {low.length ? (
        <p role="alert" className="rounded-xl bg-gold/12 px-4 py-3 text-sm text-[#8a6412]">
          <Icon name="alert" className="me-1 inline size-4" />
          {low.length} خامة وصلت لحد التنبيه: {low.map((i) => i.name).join("، ")}
        </p>
      ) : null}

      <LedgerForm />
      <InventoryForm />

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">المخزون</h2>
          <span className="chip text-micro tabular-nums">{items.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold">
                  {item.name}
                  {item.quantity <= item.lowAt ? <span className="chip ms-2 text-micro border-clay text-clay">منخفض</span> : null}
                </p>
                <p className="mt-1 text-micro text-ink-3 tabular-nums">
                  {item.quantity} {item.unit} • تنبيه عند {item.lowAt} • {item.unitCost ? `تكلفة ${item.unitCost} ج.م` : "بدون تكلفة"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <StockAdjust id={item.id} />
                <InventoryDelete id={item.id} name={item.name} />
              </div>
            </li>
          ))}
          {!items.length ? <li className="p-8 text-center text-sm text-ink-3">المخزون فاضي — أضف أول خامة.</li> : null}
        </ul>
      </section>

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">آخر الحركات</h2>
          <span className="chip text-micro tabular-nums">{ledger.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {ledger.map((row) => (
            <li key={row.id} className="flex min-w-0 items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0 truncate">
                <span className={row.kind === "income" ? "text-olive" : "text-clay"}>{row.kind === "income" ? "إيراد" : "مصروف"}</span>
                {row.category ? ` • ${row.category}` : ""} {row.note ? `— ${row.note}` : ""}
              </span>
              <span className="shrink-0 tabular-nums">
                {row.amount.toLocaleString("ar-EG-u-nu-latn")} ج.م • {timeAgo(row.happenedAt)}
              </span>
            </li>
          ))}
          {!ledger.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش حركات لسه.</li> : null}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------- Academy ------------------------------- */

export async function AcademySection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const access = await getAccess();
  const canManage = !!access && (access.role === "owner" || access.permissions.has("settings.manage"));
  const courses = await listCourses(!canManage);
  const first = courses[0]?.course.id ?? 0;
  const [detail, progress, my] = await Promise.all([
    first ? getCourse(first) : Promise.resolve(null),
    first ? getProgress(first, user.id) : Promise.resolve(null),
    dbProgress(user.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">أكاديمية حِرفتي</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          دورات ودروس تقليدية بمحتوى مكتوب، ومتابعة تقدم، وشهادة إتمام بتتسجل من السيرفر لما تخلّص كل الدروس.
        </p>
      </div>

      {canManage ? <CourseForm /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0 overflow-hidden">
          <header className="border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">الدورات ({courses.length})</h2>
          </header>
          <ul className="divide-y divide-ink/10">
            {courses.map(({ course, lessons }) => (
              <li key={course.id} className="min-w-0 p-4">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {course.title}
                  <span className="chip text-micro">{course.active ? "منشورة" : "مخفية"}</span>
                  <span className="chip text-micro tabular-nums">{lessons} درس</span>
                </p>
                <p className="mt-1 text-micro text-ink-3">
                  {course.craft ? `${course.craft} • ` : ""}
                  {course.level === "pro" ? "محترف" : course.level === "intermediate" ? "متوسط" : "مبتدئ"} • ID {course.id}
                </p>
                {course.summary ? <p className="mt-2 text-sm leading-7 text-ink-2">{course.summary}</p> : null}
              </li>
            ))}
            {!courses.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش دورات منشورة لسه.</li> : null}
          </ul>
        </section>

        <section className="card min-w-0 overflow-hidden">
          <header className="border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">تقدّمي</h2>
          </header>
          <ul className="divide-y divide-ink/10">
            {my.map(({ course, progress: p, lessons }) => (
              <li key={course.id} className="min-w-0 p-4">
                <p className="font-semibold">{course.title}</p>
                <p className="mt-1 text-micro text-ink-3 tabular-nums">
                  {p.completedLessons}/{lessons} درس
                  {p.completedAt ? " • مكتملة" : ""}
                </p>
                {p.certificateCode ? (
                  <p className="mt-1 text-micro text-olive" dir="ltr">
                    شهادة: {p.certificateCode}
                  </p>
                ) : null}
              </li>
            ))}
            {!my.length ? <li className="p-8 text-center text-sm text-ink-3">لسه مابدأتش دورة — افتح دورة من اليمين.</li> : null}
          </ul>
        </section>
      </div>

      {detail ? (
        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">{detail.course.title}</h2>
            <span className="chip text-micro tabular-nums">{progress?.completedLessons ?? 0}/{detail.lessons.length}</span>
          </header>
          <ul className="divide-y divide-ink/10">
            {detail.lessons.map((lesson, index) => (
              <li key={lesson.id} className="min-w-0 p-4">
                <p className="font-semibold">
                  {index + 1}. {lesson.title}
                  <span className="ms-2 text-micro font-normal text-ink-3 tabular-nums">{lesson.durationMinutes} دقيقة</span>
                </p>
                {lesson.body ? <p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-8 text-ink-2">{lesson.body}</p> : null}
                <LessonComplete
                  courseId={detail.course.id}
                  lessonId={lesson.id}
                  done={(progress?.completedLessons ?? 0) > index}
                />
              </li>
            ))}
            {!detail.lessons.length ? <li className="p-8 text-center text-sm text-ink-3">الدورة دي لسه بدون دروس.</li> : null}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

async function dbProgress(userId: number) {
  const { myAcademy } = await import("@/lib/growth");
  return myAcademy(userId);
}

/* ----------------------------- Achievements ----------------------------- */

export async function AchievementsSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return <NotEntitled title="الأوسمة للحرفيين" hint="فعّل ملفك الحرفي عشان تبدأ تجمع أوسمتك."  upgrade={false} />;

  const [badges, kpis] = await Promise.all([listAchievements(craftsmanId), professionalKpis(craftsmanId)]);
  const benchmark = kpis ? await craftBenchmark({ craft: kpis.craft, city: kpis.city }) : null;
  const views = await viewsThisMonth(craftsmanId);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">الإنجازات والأداء المهني</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          شروط كل وسام محسوبة في السيرفر من أرقامك الحقيقية (طلبات مكتملة، تقييمات موثّقة، التزام، دورات) —
          مفيش وسام بيتاخد أو يتعدّل يدوي.
        </p>
      </div>

      <RefreshBadges />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "طلبات مكتملة", value: kpis?.jobsDone ?? 0 },
          { label: "تقييمات", value: kpis?.reviewsCount ?? 0 },
          { label: "متوسط التقييم", value: ((kpis?.ratingTenths ?? 0) / 10).toFixed(1) },
          { label: "مشاهدات (٣٠ يوم)", value: views },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-ink-3">{s.label}</p>
            <p className="stat-num text-2xl tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {benchmark && benchmark.peers > 1 ? (
        <section className="card p-4">
          <h2 className="text-lg font-bold">مقارنة مجهولة مع متوسط تخصصك ({benchmark.peers} حرفي)</h2>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <p>
              متوسط التقييم في {kpis?.craft}: <strong className="tabular-nums">{benchmark.avgRating.toFixed(1)}</strong>
            </p>
            <p>
              متوسط سرعة الرد: <strong className="tabular-nums">{benchmark.avgResponse} دقيقة</strong>
            </p>
            <p>
              متوسط الطلبات المنفّذة: <strong className="tabular-nums">{benchmark.avgJobs}</strong>
            </p>
          </div>
          <p className="mt-2 text-micro text-ink-3">أرقام مجمّعة فقط — مفيش أي بيانات أو أسماء حرفيين آخرين.</p>
        </section>
      ) : null}

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">أوسمتي</h2>
          <span className="chip text-micro tabular-nums">{badges.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {badges.map((badge) => (
            <li key={badge.id} className="flex min-w-0 items-center justify-between gap-3 p-4">
              <span className="flex min-w-0 items-center gap-2 font-semibold">
                <Icon name={badge.icon} className="size-4 shrink-0 text-gold" />
                <span className="truncate">{badge.label}</span>
              </span>
              <span className="shrink-0 text-micro text-ink-3">
                {badge.period === "all" ? "دائم" : badge.period} • {formatDate(badge.awardedAt)}
              </span>
            </li>
          ))}
          {!badges.length ? (
            <li className="p-8 text-center text-sm text-ink-3">لسه مفيش أوسمة — كمّل طلبات وخلّي تقييماتك توصل للشرط.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------- Referrals & ambassadors ------------------------- */

export async function ReferralsSection() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const access = await getAccess();
  const isTeam = !!access && access.permissions.has("users.manage");
  const [me, referrals, code] = await Promise.all([ambassadorOf(user.id), myReferrals(user.id), referralCode(user.id)]);
  const leaderboard = isTeam ? await referralLeaderboard(20) : [];

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">الإحالات وبرنامج السفراء</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          شارك كودك، وكل حساب جديد يسجّل بيه بيتحسب لك مرة واحدة. السفراء بيتختاروا من الإدارة والمكافآت بيحددها المالك.
        </p>
      </div>

      {me ? (
        <div className="card space-y-1 border-gold/40 p-4">
          <p className="flex items-center gap-2 font-bold">
            <Icon name="crown" className="size-4 text-gold" />
            {me.badge} — {me.status === "active" ? "نشط" : "موقوف"}
          </p>
          <p className="text-sm text-ink-2">{me.rewardsNote || "المكافآت بتتحدد من إدارة المنصة."}</p>
        </div>
      ) : null}

      <div className="card min-w-0 p-5">
        <h2 className="text-lg font-bold">كود الإحالة بتاعك</h2>
        <p className="mt-2 font-mono text-2xl font-bold text-clay" dir="ltr">
          {code}
        </p>
        <p className="mt-1 text-micro text-ink-3 [overflow-wrap:anywhere]" dir="ltr">
          https://herfatyspace.vercel.app/register?ref={code}
        </p>
        <p className="mt-2 text-sm text-ink-2 tabular-nums">إحالات مسجّلة: {referrals.length}</p>
      </div>

      <ClaimReferral />

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">سجل إحالاتك</h2>
          <span className="chip text-micro tabular-nums">{referrals.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {referrals.map(({ referral, invitedName }) => (
            <li key={referral.id} className="flex min-w-0 items-center justify-between gap-3 p-4 text-sm">
              <span className="min-w-0 truncate">
                {invitedName ?? "حساب محذوف"} • {referral.status === "qualified" ? "مؤهلة" : "مسجّلة"}
              </span>
              <span className="shrink-0 text-micro text-ink-3">{timeAgo(referral.createdAt)}</span>
            </li>
          ))}
          {!referrals.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش إحالات لسه — شارك كودك.</li> : null}
        </ul>
      </section>

      {isTeam ? (
        <section className="card min-w-0 overflow-hidden">
          <header className="flex items-center justify-between border-b border-ink/10 p-4">
            <h2 className="text-lg font-bold">الإدارة: كل الإحالات</h2>
            <span className="chip text-micro tabular-nums">{leaderboard.length}</span>
          </header>
          <ul className="divide-y divide-ink/10">
            {leaderboard.map((row) => (
              <li key={row.userId} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span className="min-w-0 truncate">{row.name}</span>
                <span className="shrink-0 tabular-nums">{row.total} إحالة</span>
              </li>
            ))}
            {!leaderboard.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش إحالات مسجّلة.</li> : null}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export async function AmbassadorsSection() {
  await requirePermission("users.manage");
  const [rows, leaderboard] = await Promise.all([listAmbassadors(100), referralLeaderboard(20)]);
  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-3xl">برنامج السفراء والمكافآت</h1>
        <p className="mt-2 max-w-prose text-ink-2">
          أنت وحدك بتعيّن السفراء وتحدد مكافآتهم، وكل قرار بيتسجل في سجل الإدارة ويوصل إشعار لصاحب الحساب.
        </p>
      </div>

      <AmbassadorForm />

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">السفراء</h2>
          <span className="chip text-micro tabular-nums">{rows.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {rows.map(({ ambassador, name, email }) => (
            <li key={ambassador.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold">
                  {name} <span className="chip ms-1 text-micro border-gold text-gold">{ambassador.badge}</span>
                </p>
                <p className="text-micro text-ink-3" dir="ltr">
                  {email}
                </p>
                <p className="mt-1 text-micro text-ink-2">{ambassador.rewardsNote || "بدون مكافأة محددة"}</p>
              </div>
              <AmbassadorRemove email={email} name={name} />
            </li>
          ))}
          {!rows.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش سفراء لسه.</li> : null}
        </ul>
      </section>

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">كل الإحالات</h2>
        </header>
        <ul className="divide-y divide-ink/10">
          {leaderboard.map((row) => (
            <li key={row.userId} className="flex items-center justify-between gap-3 p-4 text-sm">
              <span className="min-w-0 truncate">{row.name}</span>
              <span className="shrink-0 tabular-nums">{row.total} إحالة</span>
            </li>
          ))}
          {!leaderboard.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش إحالات مسجّلة.</li> : null}
        </ul>
      </section>
    </div>
  );
}

export { ambassadors, CRAFTS, ReferralReward };
