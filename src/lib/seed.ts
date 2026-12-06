import { eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  ads,
  craftsmen,
  locations,
  plans,
  serviceRequests,
  siteSettings,
  specialties,
  staff,
  users,
} from "@/db/schema";
import { GOVERNORATES_SEED } from "@/lib/design";
import { CRAFT_DEFINITIONS } from "@/config/crafts";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { hashPassword, isValidEmail, normalizeEmail, passwordProblem } from "@/lib/auth";

const PLAN_SEED = [
  {
    name: "المبتدئ",
    slug: "starter",
    category: "craftsman",
    tagline: "ابدأ من غير تكلفة",
    description: "ملف أساسي لاستقبال العملاء بعد تفعيل الحساب.",
    price: 0,
    period: "month",
    badge: "مجاني",
    accent: "#1f6f6b",
    features: ["ملف حرفي في الدليل", "بطاقة رقمية", "3 صور", "3 خدمات"],
    maxPhotos: 3,
    maxVideos: 2,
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
    tagline: "للحرفي المستقل",
    description: "مساحة أكبر للأعمال والخدمات وإحصائيات أساسية.",
    price: 120,
    period: "month",
    badge: "الأكثر طلباً",
    accent: "#c8553d",
    features: ["كل مميزات المبتدئ", "10 صور وخدمات", "تقديم عروض الأسعار", "إحصائيات"],
    maxPhotos: 10,
    maxVideos: 10,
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
    tagline: "للورش والمحترفين",
    description: "مساحة أكبر وإدارة فريق العمل والإحصائيات المتقدمة.",
    price: 280,
    period: "month",
    badge: "اختيار المحترفين",
    accent: "#e0a458",
    features: ["كل مميزات الفضي", "30 صورة و20 خدمة", "5 أعضاء فريق", "دعم أولوية"],
    maxPhotos: 30,
    maxVideos: 30,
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
    tagline: "ظهور أوسع في نتائج البحث",
    description: "أولوية ظهور إضافية للحرفيين في التخصص والمحافظة.",
    price: 420,
    period: "month",
    badge: "ظهور مميز",
    accent: "#d99b3f",
    features: ["أولوية في نتائج البحث", "ظهور مميز", "50 صورة و30 خدمة", "إحصائيات"],
    maxPhotos: 50,
    maxVideos: 50,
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
    name: "الشركات والمؤسسات",
    slug: "platinum",
    category: "company",
    tagline: "للشركات ومراكز الصيانة",
    description: "حساب مؤسسي متعدد الفنيين مع أدوات إدارة متقدمة.",
    price: 750,
    period: "month",
    badge: "باقة الشركات",
    accent: "#17140f",
    features: ["كل مميزات الظهور المميز", "25 عضو فريق", "خدمات وصور أكثر", "تقارير أداء"],
    maxPhotos: 200,
    maxVideos: 200,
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

const LEGACY_DEMO_SLUGS = [
  "amir-fathy",
  "omar-ragab",
  "sayed-shalaby",
  "mahmoud-samean",
  "fatma-el-sayed",
  "karim-abdelfattah",
  "wael-nabil",
  "islam-reggab",
  "ahmed-fathy",
  "noha-sadek",
];

const LEGACY_DEMO_EMAILS = [
  "sara@hirfa.eg",
  "maha@hirfa.eg",
  "karim@hirfa.eg",
  "noura@hirfa.eg",
  ...LEGACY_DEMO_SLUGS.map((slug) => `${slug}@hirfa.eg`),
];

const LEGACY_DEMO_AD_TITLES = [
  "خصم 20% على عدد النجارة والكهرباء الأصلية",
  "دهانات أصلية وألوان كمبيوتر بأقل سعر متر",
  "توريد خامات السباكة والكهرباء المعتمدة بالضمان",
  "خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل",
  "مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل",
];

let seedPromise: Promise<void> | null = null;

export function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      console.error("seed failed", error);
    });
  }
  return seedPromise;
}

async function runSeed() {
  await db.transaction(async (tx) => {
    // Serialize cleanup/bootstrapping across server instances.
    await tx.execute(sql`select pg_advisory_xact_lock(20261205)`);

    // Self-migration: databases created by an older release get the reviewer link automatically.
    const reviewerColumn = await tx.execute(
      sql`select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'reviews' and column_name = 'author_user_id'`,
    );
    if (reviewerColumn.rows.length === 0) {
      await tx.execute(
        sql`alter table reviews add column if not exists author_user_id integer references users(id) on delete set null`,
      );
      await tx.execute(sql`create index if not exists reviews_author_user_idx on reviews (author_user_id)`);
    }

    const cleanupKey = "system.legacy_demo_cleanup.v1";
    const [cleanupMarker] = await tx
      .select({ key: siteSettings.key })
      .from(siteSettings)
      .where(eq(siteSettings.key, cleanupKey))
      .limit(1);

    if (!cleanupMarker) {
      await tx
        .delete(serviceRequests)
        .where(inArray(serviceRequests.trackingCode, ["HRF-1042", "HRF-1088", "HRF-2001"]));
      await tx.delete(craftsmen).where(inArray(craftsmen.slug, LEGACY_DEMO_SLUGS));
      await tx.delete(users).where(inArray(users.email, LEGACY_DEMO_EMAILS));
      await tx
        .delete(staff)
        .where(inArray(staff.email, ["maha@hirfa.eg", "karim@hirfa.eg", "noura@hirfa.eg"]));
      await tx.delete(ads).where(inArray(ads.title, LEGACY_DEMO_AD_TITLES));
      await tx.insert(siteSettings).values({ key: cleanupKey, value: { completed: true } });
    }

    await tx
      .insert(siteSettings)
      .values({ key: "site", value: DEFAULT_SETTINGS })
      .onConflictDoNothing({ target: siteSettings.key });

    await tx.insert(plans).values(PLAN_SEED).onConflictDoNothing({ target: plans.slug });

    // Crafts come from src/config/crafts.ts — new entries are added on the next start.
    for (const [index, craft] of CRAFT_DEFINITIONS.entries()) {
      const fields = {
        icon: craft.icon,
        photo: craft.photo,
        description: craft.description ?? `تخصص ${craft.name} وخدماته في مصر.`,
        sortOrder: index + 1,
      };
      const [existing] = await tx
        .select({ id: specialties.id })
        .from(specialties)
        .where(or(eq(specialties.slug, craft.slug), eq(specialties.name, craft.name)))
        .limit(1);
      if (existing) {
        await tx
          .update(specialties)
          .set(craft.active === false ? { ...fields, active: false } : fields)
          .where(eq(specialties.id, existing.id));
      } else {
        await tx
          .insert(specialties)
          .values({ name: craft.name, slug: craft.slug, ...fields, active: craft.active !== false });
      }
    }

    await tx
      .insert(locations)
      .values(
        GOVERNORATES_SEED.map((location, index) => ({
          governorate: location.governorate,
          areas: [...location.areas],
          lat: location.lat,
          lng: location.lng,
          active: true,
          sortOrder: index + 1,
        })),
      )
      .onConflictDoNothing({ target: locations.governorate });

    await ensureBootstrapOwner(tx);
  });
}

async function ensureBootstrapOwner(tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) {
  const email = normalizeEmail(process.env.BOOTSTRAP_OWNER_EMAIL ?? "");
  const password = process.env.BOOTSTRAP_OWNER_PASSWORD ?? "";
  const name = (process.env.BOOTSTRAP_OWNER_NAME ?? "مالك المنصة").trim().slice(0, 80);

  if (!isValidEmail(email) || !password || passwordProblem(password)) return;

  const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return;

  const [owner] = await tx.select({ id: users.id }).from(users).where(eq(users.role, "owner")).limit(1);
  if (owner) return;

  await tx.insert(users).values({
    name: name || "مالك المنصة",
    email,
    passwordHash: hashPassword(password),
    role: "owner",
    status: "active",
  });
}
