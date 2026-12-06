"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings, users } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { logSecurityEvent } from "@/lib/audit";
import { DEFAULT_FOOTER, parseGroups, safeHref, type FooterSettings } from "@/lib/footer";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings";

/** Only the platform owner (role='owner' in the database) may edit the footer. */
async function requireDatabaseOwner() {
  const access = await requirePermission("footer.manage");
  const [row] = await db
    .select({ role: users.role, status: users.status })
    .from(users)
    .where(eq(users.id, access.user.id))
    .limit(1);
  if (row?.role !== "owner" || row.status !== "active") {
    await logSecurityEvent({
      type: "request.denied",
      severity: "warning",
      userId: access.user.id,
      path: "/action:footer.manage",
      message: "non-owner attempted footer change",
    });
    redirect("/dashboard?denied=1");
  }
  return access;
}

async function save(value: FooterSettings) {
  await db
    .insert(siteSettings)
    .values({ key: "footer", value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
  revalidateTag("footer", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/footer");
}

export async function updateFooterAction(formData: FormData) {
  await requireDatabaseOwner();
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const on = (k: string) => formData.get(k) === "on";
  await save({
    about: text("about", 400),
    copyright: text("copyright", 160),
    showLinks: on("showLinks"),
    showSocial: on("showSocial"),
    showThemeToggle: on("showThemeToggle"),
    showInstall: on("showInstall"),
    groups: parseGroups(String(formData.get("groups") ?? "")),
  });
  redirect("/dashboard/footer?saved=1");
}

/** Contact details & social links — owner only. */
export async function updateContactAction(formData: FormData) {
  await requireDatabaseOwner();
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const url = (k: string) => {
    const v = text(k, 300);
    return v ? (safeHref(v) ?? "") : "";
  };
  const digits = (k: string) => text(k, 20).replace(/[^\d+]/g, "");
  const email = text("email", 120);
  const contact = {
    phone: digits("phone"),
    whatsapp: digits("whatsapp").replace(/^\+/, ""),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "",
    address: text("address", 160),
    facebook: url("facebook"),
    instagram: url("instagram"),
    tiktok: url("tiktok"),
  } satisfies Partial<SiteSettings>;
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, "site")).limit(1);
  const value = { ...DEFAULT_SETTINGS, ...((row?.value ?? {}) as Partial<SiteSettings>), ...contact };
  await db
    .insert(siteSettings)
    .values({ key: "site", value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
  revalidateTag("settings", { expire: 0 });
  revalidatePath("/", "layout");
  redirect("/dashboard/footer?saved=1");
}

/** Side drawer placement — owner only. */
export async function updateDrawerAction(formData: FormData) {
  await requireDatabaseOwner();
  const side = formData.get("drawerSide") === "right" ? "right" : "left";
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, "site")).limit(1);
  const value = { ...DEFAULT_SETTINGS, ...((row?.value ?? {}) as Partial<SiteSettings>), drawerSide: side } satisfies SiteSettings;
  await db
    .insert(siteSettings)
    .values({ key: "site", value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
  revalidateTag("settings", { expire: 0 });
  revalidatePath("/", "layout");
  redirect("/dashboard/footer?saved=1");
}

export async function resetFooterAction() {
  await requireDatabaseOwner();
  await save(DEFAULT_FOOTER);
  redirect("/dashboard/footer?saved=1");
}
