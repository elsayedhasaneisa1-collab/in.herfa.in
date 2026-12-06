import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { locations, plans, siteSettings } from "@/db/schema";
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

      // Demo cleanup is a one-time SQL step (supabase/full-setup.sql); never read files at request time.

      // Taxonomy (governorates + their cities) — system data, idempotent and additive.
      // All 27 governorates from src/config/egypt.json are present; owner edits survive
      // (new cities are merged in, nothing the owner added is ever removed).
      const existingLocs = await tx.select().from(locations);
      const byName = new Map(existingLocs.map((row) => [row.governorate, row]));
      const missing = GOVERNORATES_SEED.filter((g) => !byName.has(g.governorate));
      if (missing.length) {
        await tx
          .insert(locations)
          .values(
            missing.map((g) => ({
              governorate: g.governorate,
              areas: [...g.areas],
              lat: g.lat,
              lng: g.lng,
              active: true,
              sortOrder: GOVERNORATES_SEED.indexOf(g) + 1,
            })),
          )
          .onConflictDoNothing({ target: locations.governorate });
      }
      for (const g of GOVERNORATES_SEED) {
        const row = byName.get(g.governorate);
        if (!row) continue;
        const merged = [...new Set([...row.areas, ...g.areas])];
        if (merged.length !== row.areas.length) {
          await tx.update(locations).set({ areas: merged }).where(eq(locations.id, row.id));
        }
      }
      // Rows that were really cities (not governorates) in the old seed are retired —
      // the owner can reactivate them from /dashboard/taxonomy at any time.
      const LEGACY_CITY_ROWS = ["المنصورة", "طنطا", "الزقازيق"];
      const legacy = existingLocs.filter((row) => LEGACY_CITY_ROWS.includes(row.governorate) && row.active);
      if (legacy.length) {
        await tx
          .update(locations)
          .set({ active: false })
          .where(inArray(locations.id, legacy.map((row) => row.id)));
      }

      // Subscription plans — keep the catalogue in sync by slug.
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

      // Default site settings row.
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

      // The platform owner lives ONLY in Supabase (public.users role='owner'),
      // created once with supabase/create-owner.sql. No env variable can create one.
    });
  } catch (error) {
    // Never take the whole site down (e.g. a brief connection drop at peak). Retry after 30s.
    console.error("[seed] bootstrap failed", error);
    setTimeout(() => {
      seedPromise = null;
    }, 30_000);
  }
}
