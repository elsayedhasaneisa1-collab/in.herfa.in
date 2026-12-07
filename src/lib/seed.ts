import { eq, inArray, sql } from "drizzle-orm";
import { STORE_SCHEMA_SQL } from "@/lib/store-schema";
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

/**
 * Self-healing schema: craftsmen.place_details was added after the first Supabase install.
 * Create it on boot (metadata-only ADD COLUMN, short lock_timeout) so production never breaks
 * before supabase/full-setup.sql is re-run. One catalog lookup per server instance.
 */
async function ensureColumns() {
  try {
    const { rows } = await db.execute(
      sql`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'craftsmen' and column_name = 'place_details' limit 1`,
    );
    if (rows.length) return;
    await db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '5s'`);
      await tx.execute(sql`alter table public.craftsmen add column if not exists place_details text not null default ''`);
    });
  } catch (error) {
    console.error("[seed] could not add craftsmen.place_details — run supabase/full-setup.sql", error);
  }
}

/**
 * Self-healing schema for production databases that have not re-run supabase/full-setup.sql:
 * columns/tables added after the first install are created once (metadata-only, short
 * lock_timeout). Without this, every craftsmen/plans query fails on an older database.
 */
async function ensureLaterSchema() {
  const steps: Array<{ check: ReturnType<typeof sql>; apply: Array<ReturnType<typeof sql>>; label: string }> = [
    {
      label: "craftsmen.cover_video_url",
      check: sql`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'craftsmen' and column_name = 'cover_video_url'`,
      apply: [sql`alter table public.craftsmen add column if not exists cover_video_url text not null default ''`],
    },
    {
      label: "plans.cover_video",
      check: sql`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'plans' and column_name = 'cover_video'`,
      apply: [
        sql`alter table public.plans add column if not exists cover_video boolean not null default false`,
        // same default the seed uses: paid or company plans may show a video cover
        sql`update public.plans set cover_video = (category <> 'craftsman' or price > 0)`,
      ],
    },
    {
      label: "notifications.created_at index",
      check: sql`select 1 from pg_indexes where schemaname = 'public' and indexname = 'notif_created_idx'`,
      apply: [sql`create index if not exists notif_created_idx on public.notifications (created_at)`],
    },
    {
      label: "store / complaints / jobs / discount codes",
      check: sql`select 1 from information_schema.tables where table_schema = 'public' and table_name = 'discount_codes'
                 and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name = 'discount_amount')`,
      apply: STORE_SCHEMA_SQL.map((q) => sql.raw(q)),
    },
    {
      label: "push tables",
      check: sql`select 1 from information_schema.tables where table_schema = 'public' and table_name = 'push_subscriptions'
                 and exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'app_secrets')`,
      apply: [
        sql`create table if not exists public.app_secrets (key text primary key, value text not null, created_at timestamptz not null default now())`,
        sql`create table if not exists public.push_subscriptions (
              id serial primary key,
              user_id integer not null references public.users(id) on delete cascade,
              session_id text references public.sessions(id) on delete cascade,
              endpoint text not null, p256dh text not null, auth text not null,
              user_agent text not null default '', created_at timestamptz not null default now(),
              last_used_at timestamptz not null default now())`,
        sql`create unique index if not exists push_endpoint_idx on public.push_subscriptions (endpoint)`,
        sql`create index if not exists push_user_idx on public.push_subscriptions (user_id)`,
        sql`alter table public.app_secrets enable row level security`,
        sql`alter table public.push_subscriptions enable row level security`,
        sql`revoke all on table public.app_secrets, public.push_subscriptions from public`,
      ],
    },
  ];
  for (const step of steps) {
    try {
      const { rows } = await db.execute(step.check);
      if (rows.length) continue;
      await db.transaction(async (tx) => {
        await tx.execute(sql`set local lock_timeout = '5s'`);
        for (const q of step.apply) await tx.execute(q);
      });
    } catch (error) {
      console.error(`[seed] could not create ${step.label} — run supabase/full-setup.sql`, error);
    }
  }
}

async function runSeed() {
  await ensureLaterSchema();
  await ensureColumns();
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
      // Before retiring them, move existing records into the real governorate:
      // the old "city as governorate" becomes the city, the old free-text area becomes the details.
      const LEGACY_GOVERNORATE: Record<string, string> = { المنصورة: "الدقهلية", طنطا: "الغربية", الزقازيق: "الشرقية" };
      for (const row of legacy) {
        const legacyName = row.governorate;
        const governorate = LEGACY_GOVERNORATE[legacyName];
        if (!governorate) continue;
        await tx.execute(sql`update public.craftsmen
          set place_details = case when place_details = '' then area else place_details end,
              area = ${legacyName}, city = ${governorate}
          where city = ${legacyName}`);
        await tx.execute(sql`update public.users
          set area = case when area = '' then ${legacyName} else ${legacyName} || ' — ' || area end, city = ${governorate}
          where city = ${legacyName}`);
        await tx.execute(sql`update public.service_requests
          set area = case when area = '' then ${legacyName} else ${legacyName} || ' — ' || area end, city = ${governorate}
          where city = ${legacyName}`);
        await tx.execute(sql`update public.ads set city = ${governorate} where city = ${legacyName}`);
      }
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
          .values({
            ...planData,
            coverVideo: planData.category !== "craftsman" || planData.price > 0,
          } as typeof planData)
          .onConflictDoUpdate({
            target: plans.slug,
            set: {
              category: planData.category,
              searchBoost: planData.searchBoost,
              // paid / company plans may use a video cover; the owner can change it per plan
              coverVideo: planData.category !== "craftsman" || planData.price > 0,
            },
          });
      }

      // One-time: unlock the craftsman modules (CRM, accounts/inventory, academy) on every
      // existing plan. Guarded by a settings flag so an owner who later disables a module is
      // never overridden by a redeploy.
      const [modulesFlag] = await tx
        .select({ key: siteSettings.key })
        .from(siteSettings)
        .where(eq(siteSettings.key, "plans.modules_v1"))
        .limit(1);
      if (!modulesFlag) {
        await tx.execute(
          sql`update plans set crm = true, inventory = true, academy = true where active = true`,
        );
        await tx.insert(siteSettings).values({ key: "plans.modules_v1", value: { appliedAt: new Date().toISOString() } });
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
