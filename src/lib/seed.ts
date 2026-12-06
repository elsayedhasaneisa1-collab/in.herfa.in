import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  ads,
  craftsmen,
  locations,
  plans,
  reports,
  serviceRequests,
  siteSettings,
  specialties,
  staff,
  users,
} from "@/db/schema";
import { hashPassword, isValidEmail, passwordProblem, verifyPassword } from "@/lib/auth";
import { CRAFTS, GOVERNORATES_SEED } from "@/lib/design";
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
    description: "باقة مخصصة للحرفيين اللي عايزين يظهروا في أول 3 نتائج وفي الصفحة الرئيسية.",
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
    description: "حساب مؤسسي متعدد الفنيين، إدارة فرق عمل، وظهور في واجهة المنصة.",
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
/* One-time cleanup of the old demo / test data                         */
/* ------------------------------------------------------------------ */

/** Slugs of the craftsmen that older versions seeded as demo content. */
const DEMO_CRAFTSMAN_SLUGS = [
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

/** Titles of the ads that older versions seeded as demo content. */
const DEMO_AD_TITLES = [
  "خصم 20% على عدد النجارة والكهرباء الأصلية",
  "دهانات أصلية وألوان كمبيوتر بأقل سعر متر",
  "توريد خامات السباكة والكهرباء المعتمدة بالضمان",
  "خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل",
  "مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل",
];

const DEMO_CLEANUP_FLAG = "demo_cleanup_v1";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Removes everything older versions fabricated: demo craftsmen (and all
 * their reviews/services/gallery/subscriptions via FK cascades), the demo
 * customer, demo staff rows and the demo marketplace requests/ads.
 * Runs exactly once; real accounts created by real people are untouched.
 */
async function cleanupDemoData(tx: Tx) {
  const [flag] = await tx
    .select({ key: siteSettings.key })
    .from(siteSettings)
    .where(eq(siteSettings.key, DEMO_CLEANUP_FLAG))
    .limit(1);
  if (flag) return;

  // Never delete accounts by email domain, phone, or a slug alone.
  const emails = [...DEMO_CRAFTSMAN_SLUGS.map(slug=>`${slug}@hirfa.eg`),"sara@hirfa.eg"];
  const exact = await tx.select().from(users).where(inArray(users.email,emails));
  const fixtures = exact.filter(u=>["customer","craftsman"].includes(u.role) && verifyPassword("hirfa1234",u.passwordHash));
  const demoUserIds = fixtures.map(u=>u.id);
  if (demoUserIds.length) {
    const profiles=await tx.select({id:craftsmen.id}).from(craftsmen).where(and(inArray(craftsmen.userId,demoUserIds),inArray(craftsmen.slug,DEMO_CRAFTSMAN_SLUGS)));
    const ids=profiles.map(c=>c.id);
    if(ids.length){
      await tx.delete(reports).where(and(inArray(reports.craftsmanId,ids),eq(reports.reason,"رقم تليفون لا يخص صاحب الحرفة")));
      await tx.delete(craftsmen).where(inArray(craftsmen.id,ids));
    }
    await tx.delete(users).where(inArray(users.id,demoUserIds));
  }
  for(const [code,title] of [["HRF-2001","ترميم دولاب خشب وتغيير المفصلات"],["HRF-1042","تجديد مطبخ خشب وتركيب مفصلات سوفت كلوز"],["HRF-1088","صيانة وشحن تكييف سبليت 2.25 حصان"]]){
    await tx.delete(serviceRequests).where(and(eq(serviceRequests.trackingCode,code),eq(serviceRequests.title,title)));
  }
  await tx.delete(staff).where(and(isNull(staff.userId),inArray(staff.email,["maha@hirfa.eg","karim@hirfa.eg","noura@hirfa.eg"])));

  const oldPortraits=Array.from({length:10},(_,i)=>`/images/avatars/craftsman-${i+1}.jpg`);
  await tx.update(craftsmen).set({avatarUrl:""}).where(inArray(craftsmen.avatarUrl,oldPortraits));
  await tx.update(users).set({avatarUrl:""}).where(inArray(users.avatarUrl,oldPortraits));
  // Seeded demo ads.
  await tx.delete(ads).where(inArray(ads.title, DEMO_AD_TITLES));

  await tx.insert(siteSettings).values({
    key: DEMO_CLEANUP_FLAG,
    value: { done: true, at: new Date().toISOString() },
  });
}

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

      // Remove old demo / test data exactly once.
      await cleanupDemoData(tx);

      // Taxonomy (specialties + governorates) — system data, idempotent.
      // Craft taxonomy is file-based; PostgreSQL stores accounts, regions and activity.
      const existingLocs = await tx.select({ id: locations.id }).from(locations).limit(1);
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
        await tx.insert(siteSettings).values({ key: "site", value: DEFAULT_SETTINGS });
      }

      // Never provision a publicly known password or promote an existing customer.
      const email=process.env.OWNER_EMAIL?.trim().toLowerCase();
      const password=process.env.OWNER_PASSWORD;
      if (email && password && isValidEmail(email) && !passwordProblem(password)) {
        const [owner] = await tx.select({id:users.id,email:users.email,hash:users.passwordHash}).from(users).where(eq(users.role,"owner")).limit(1);
        if(!owner) await tx.insert(users).values({name:"مالك المنصة",email,passwordHash:hashPassword(password),role:"owner",status:"active"}).onConflictDoNothing({target:users.email});
        else if(owner.email===email && verifyPassword("hirfa1234",owner.hash)) await tx.update(users).set({passwordHash:hashPassword(password)}).where(eq(users.id,owner.id));
      }
    });
  } catch (error) {
    // Never take the site down because seeding hiccuped; log and continue.
    seedPromise = null;
    console.error("[seed] bootstrap failed", error);
  }
}
