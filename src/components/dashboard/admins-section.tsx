import { redirect } from "next/navigation";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { staff, users } from "@/db/schema";
import { removeAdminAction, saveAdminAction } from "@/app/actions/payments";
import { Icon } from "@/components/icons";
import { canAccess } from "@/lib/guard";
import { ALL_PERMISSIONS, normalizeRole, OWNER_ONLY_KEYS, PERMISSION_LABELS } from "@/lib/permissions";

export async function AdminsSection() {
  const allowed = await canAccess("admins.manage");
  if (!allowed.allowed) redirect("/dashboard?denied=1");

  const rows = await db
    .select({ user: users, staff: staff })
    .from(users)
    .leftJoin(staff, eq(staff.userId, users.id))
    // only platform-team roles (not every customer) → small, index-friendly query
    .where(inArray(users.role, ["owner", "admin", "moderator", "staff"]))
    .limit(200);

  const team = rows.filter(({ user }) => ["admin", "moderator", "owner"].includes(normalizeRole(user.role)));
  const grantable = ALL_PERMISSIONS.filter((key) => !OWNER_ONLY_KEYS.includes(key));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">المدراء والصلاحيات</h1>
        <p className="mt-2 max-w-2xl text-ink-2">
          أنت وحدك تستطيع إنشاء المدراء وتحديد صلاحياتهم أو سحبها في أي وقت.
        </p>
        <p className="mt-2 max-w-2xl rounded-xl border border-ink/10 bg-sand-2 px-3 py-2 text-xs leading-6 text-ink-2">
          <Icon name="shield" className="me-1 inline size-3.5 text-clay" />
          يمكن أن يكون للمنصة أكثر من مالك. إضافة مالك أو سحب صلاحيته تتم من Supabase فقط عبر
          <span className="mx-1 font-mono" dir="ltr">supabase/add-owner.sql</span>و
          <span className="mx-1 font-mono" dir="ltr">supabase/remove-owner.sql</span>— وليس من لوحة التحكم.
        </p>
      </div>

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">فريق المنصة</h2>
          <span className="chip text-[10px]">{team.length} عضو</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {team.map(({ user, staff: staffRow }) => (
            <li key={user.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {user.name}
                  <span className="chip text-[10px]">
                    {normalizeRole(user.role) === "owner"
                      ? "مالك"
                      : normalizeRole(user.role) === "admin"
                        ? "مدير"
                        : "مشرف"}
                  </span>
                  {user.id === allowed.access!.user.id ? (
                    <span className="chip border-olive text-[10px] text-olive">أنت</span>
                  ) : null}
                </p>
                <p className="text-xs text-ink-3" dir="ltr">
                  {user.email}
                </p>
                {Array.isArray(staffRow?.permissions) && staffRow.permissions.length ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {staffRow.permissions.slice(0, 6).map((p) => (
                      <span key={p} className="chip text-[10px]">
                        {PERMISSION_LABELS[p] ?? p}
                      </span>
                    ))}
                    {staffRow.permissions.length > 6 ? (
                      <span className="chip text-[10px]">+{staffRow.permissions.length - 6}</span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {normalizeRole(user.role) !== "owner" && staffRow ? (
                <form action={removeAdminAction}>
                  <input type="hidden" name="userId" value={user.id} />
                  <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs text-clay">
                    سحب الوصول
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold">إضافة أو تعديل مدير</h2>
        <p className="mt-1 text-xs text-ink-3">
          لو الإيميل موجود بالفعل كعضو طاقم، سيتم تحديث صلاحياته فقط.
        </p>
        <form action={saveAdminAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label>
            <span className="label">الاسم</span>
            <input name="name" className="input" required maxLength={80} />
          </label>
          <label>
            <span className="label">الإيميل</span>
            <input name="email" type="email" className="input" dir="ltr" required />
          </label>
          <label>
            <span className="label">الدور</span>
            <select name="role" className="input" defaultValue="admin">
              <option value="admin">مدير</option>
              <option value="moderator">مشرف</option>
            </select>
          </label>
          <label>
            <span className="label">كلمة السر (للحساب الجديد)</span>
            <input name="password" type="password" className="input" dir="ltr" minLength={8} autoComplete="new-password" />
          </label>

          <fieldset className="sm:col-span-2">
            <legend className="label">الصلاحيات الممنوحة</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {grantable.map((key) => (
                <label key={key} className="flex items-center gap-2 rounded-xl border border-ink/10 px-3 py-2 text-xs">
                  <input type="checkbox" name="permissions" value={key} className="size-4" />
                  {PERMISSION_LABELS[key] ?? key}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary">
              <Icon name="users" className="size-4" />
              حفظ العضو
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
