import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { locations, plans, siteSettings, users } from "@/db/schema";
// Owner accounts are managed only in the database. No env-based owner bootstrap.
import { GOVERNORATES_SEED } from "@/lib/design";
import { DEFAULT_SETTINGS } from "@/lib/settings";

/* ------------------------------------------------------------------ */
/* Subscription plans (system data — editable later from the dashboard) */
/* ------------------------------------------------------------------ */

const PLANS = [
  {
    name: "المبتدئ",
    slug: "starter",
    category: "craftsman",
    tagline: "ابدأ من غير فلوس",
    description: "كل اللي محتاجه عشان تظهر في الدليل وتستقبل طلبات.",
    price: 0,
    period: "month",
    badge: "مجاني",
    accent: "#1f6f6b",
    features: [
      "ملف حرفي كامل في الدليل",
      "بطاقة رقمية جاهزة للتحميل",
      "3 صور من شغلك",
      "3 خدمات معروضة",
      "استقبال طلبات العملاء",
    ],
    maxPhotos: 3,
    maxServices: 3,
    teamSeats: 0,
    searchBoost: 0,
    analytics: false,
    customCard: true,
    prioritySupport: false,
    featured: false,
    active: true,
    sortOrder: 1,
  },
  {
    name: "الفضي",
    slug: "silver",
    category: "craftsman",
    tagline: "الأكثر طلباً للحرفيين",
    description: "باقة متوازنة للحرفي اللي عايز طلبات وعروض أكتر كل أسبوع.",
    price: 120,
    period: "month",
    badge: "الأكثر طلباً",
    accent: "#c8553d",
    features: [
      "كل مميزات المبتدئ",
      "تقديم عروض أسعار في سوق الطلبات",
      "10 صور وفيديو + 10 خدمات",
      "تصميم بطاقة مخصص بالكامل",
      "أولوية طلب توثيق الحساب",
      "إحصائيات المشاهدات",
    ],
    maxPhotos: 10,
    maxServices: 10,
    teamSeats: 2,
    searchBoost: 15,
    analytics: true,
    customCard: true,
    prioritySupport: false,
    featured: true,
    active: true,
    sortOrder: 2,
  },
  {
    name: "الذهبي",
    slug: "gold",
    category: "craftsman",
    tagline: "لأصحاب الورش والمحترفين",
    description: "أدوات إدارة كاملة + طاقم عمل + أولوية في السوق.",
    price: 280,
    period: "month",
    badge: "اختيار المحترفين",
    accent: "#e0a458",
    features: [
      "كل مميزات الفضي",
      "أولوية قصوى في عروض الأسعار",
      "30 صورة وفيديو + 20 خدمة",
      "5 أعضاء في طاقم العمل",
      "دعم ذو أولوية",
      "تحليلات مشاهدات وتحويل متقدمة",
    ],
    maxPhotos: 30,
    maxServices: 20,
    teamSeats: 5,
    searchBoost: 30,
    analytics: true,
    customCard: true,
    prioritySupport: true,
    featured: false,
    active: true,
    sortOrder: 3,
  },
  {
    name: "الظهور المميز",
    slug: "featured-boost",
    category: "featured",
    tagline: "تصدر نتائج البحث في محافظتك",
    description:
      "باقة مخصصة للحرفيين اللي عايزين يظهروا في أول 3 نتائج وفي الصفحة الرئيسية.",
    price: 420,
    period: "month",
    badge: "أول النتائج",
    accent: "#d99b3f",
    features: [
      "تثبيت في أول نتائج البحث والتخصص",
      "ترشيح ذكي تلقائي للعملاء القريبين",
      "ظهور في قسم أبرز الحرفيين بالرئيسية",
      "50 صورة وفيديو + 30 خدمة",
      "شارة «ظهور مميز»",
    ],
    maxPhotos: 50,
    maxServices: 30,
    teamSeats: 5,
    searchBoost: 80,
    analytics: true,
    customCard: true,
    prioritySupport: true,
    featured: true,
    active: true,
    sortOrder: 4,
  },
  {
    name: "مؤسسات الصيانة والشركات",
    slug: "platinum",
    category: "company",
    tagline: "للشركات ومراكز الصيانة المعتمدة",
    description:
      "حساب مؤسسي متعدد الفنيين، إدارة فرق عمل، وظهور في واجهة المنصة.",
    price: 750,
    period: "month",
    badge: "باقة الشركات",
    accent: "#17140f",
    features: [
      "كل مميزات الظهور المميز",
      "حساب شركة / مؤسسة صيانة رسمي",
      "عدد صور وفيديوهات وخدمات مفتوح",
      "حتى 25 عضو فني وإداري بصلاحيات",
      "إدارة طلبات وعقود الصيانة",
      "تقارير أداء شهرية",
    ],
    maxPhotos: 200,
    maxServices: 80,
    teamSeats: 25,
    searchBoost: 60,
    analytics: true,
    customCard: true,
    prioritySupport: true,
    featured: false,
    active: true,
    sortOrder: 5,
  },
];

// The same audited SQL is usable in the SQL Editor and here. It is atomic,
// idempotent, and matches released fixture signatures regardless of old cleanup flags.
const cleanupFile = join(process.cwd(), "supabase", "remove-demo.sql");

/* ------------------------------------------------------------------ */
/* Bootstrap: taxonomy, plans, settings, platform owner                 */
/* ------------------------------------------------------------------ */

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded() {
  if (!seedPromise) seedPromise = runSeed();
  return seedPromise;
}

async function runSeed() {
  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(20260210)`);

      // Best-effort legacy demo cleanup. If schema/file differs, don't block bootstrap.
      try {
        await tx.execute(sql.raw("savepoint seed_cleanup"));
        const cleanupSql = await readFile(cleanupFile, "utf8");
        await tx.execute(sql.raw(cleanupSql));
        await tx.execute(sql.raw("release savepoint seed_cleanup"));
      } catch (cleanupError) {
        try {
          await tx.execute(sql.raw("rollback to savepoint seed_cleanup"));
          await tx.execute(sql.raw("release savepoint seed_cleanup"));
        } catch {
          // ignore savepoint rollback issues
        }
        console.warn("[seed] demo cleanup skipped", cleanupError);
      }

      // Taxonomy (governorates) — system data, idempotent.
      try {
        await tx.execute(sql.raw("savepoint seed_locations"));
        const existingLocs = await tx
          .select({ id: locations.id })
          .from(locations)
          .limit(1);
        if (existingLocs.length === 0) {
          await tx.insert(locations).values(
            GOVERNORATES_SEED.map((g, idx) => ({
              governorate: g.governorate,
              areas: [...g.areas],
              lat: g.lat,
              lng: g.lng,
              active: true,
              sortOrder: idx + 1,
            })),
          );
        }
        await tx.execute(sql.raw("release savepoint seed_locations"));
      } catch (e) {
        try {
          await tx.execute(sql.raw("rollback to savepoint seed_locations"));
          await tx.execute(sql.raw("release savepoint seed_locations"));
        } catch {}
        console.warn("[seed] locations bootstrap skipped", e);
      }

      // Subscription plans — keep the catalogue in sync by slug.
      try {
        await tx.execute(sql.raw("savepoint seed_plans"));
        for (const planData of PLANS) {
          await tx
            .insert(plans)
            .values(planData)
            .onConflictDoUpdate({
              target: plans.slug,
              set: {
                category: planData.category,
                searchBoost: planData.searchBoost,
              },
            });
        }
        await tx.execute(sql.raw("release savepoint seed_plans"));
      } catch (e) {
        try {
          await tx.execute(sql.raw("rollback to savepoint seed_plans"));
          await tx.execute(sql.raw("release savepoint seed_plans"));
        } catch {}
        console.warn("[seed] plans bootstrap skipped", e);
      }

      // Default site settings row.
      try {
        await tx.execute(sql.raw("savepoint seed_settings"));
        const [settingsRow] = await tx
          .select({ key: siteSettings.key })
          .from(siteSettings)
          .where(eq(siteSettings.key, "site"))
          .limit(1);
        if (!settingsRow) {
          await tx
            .insert(siteSettings)
            .values({ key: "site", value: DEFAULT_SETTINGS });
        }
        await tx.execute(sql.raw("release savepoint seed_settings"));
      } catch (e) {
        try {
          await tx.execute(sql.raw("rollback to savepoint seed_settings"));
          await tx.execute(sql.raw("release savepoint seed_settings"));
        } catch {}
        console.warn("[seed] settings bootstrap skipped", e);
      }

      // Owner accounts are managed only in the database (Supabase/PostgreSQL).
      // No owner credentials are bootstrapped from environment variables.
    });
  } catch (error) {
    // Allow next request to retry, but don't crash the whole app if DB/schema isn't ready.
    seedPromise = null;
    console.error("[seed] bootstrap failed", error);
  }
}
