import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  ads,
  cardDesigns,
  craftsmen,
  DEFAULT_AVAILABILITY,
  gallery,
  locations,
  notifications,
  plans,
  quotes,
  reports,
  reviews,
  serviceRequests,
  services,
  siteSettings,
  specialties,
  staff,
  subscriptions,
  users,
  verificationRequests,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { cityCoords, CRAFTS, GOVERNORATES_SEED } from "@/lib/design";
import { DEFAULT_SETTINGS } from "@/lib/settings";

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

const ADS_SEED = [
  {
    title: "خصم 20% على عدد النجارة والكهرباء الأصلية",
    advertiserName: "شركة النيل للعدد والمعدات",
    description: "كل مستلزمات الورش والفنيين بضمان الوكيل وتوصيل لحد باب الورشة في كل المحافظات.",
    badge: "إعلان محل أدوات",
    imageUrl: "/images/crafts/craft-5.jpg",
    linkUrl: "/craftsmen?craft=%D9%86%D8%AC%D8%A7%D8%B1%D8%A9",
    ctaLabel: "تصفح العروض",
    placement: "home",
    craft: "",
    city: "القاهرة",
    active: true,
    sortOrder: 1,
  },
  {
    title: "دهانات أصلية وألوان كمبيوتر بأقل سعر متر",
    advertiserName: "توكيل ألوان مصر للدهانات",
    description: "بلاستيك مط ولامع ومعجون أكريليك مع خدمة التوصيل السريع للمشروعات والشقق.",
    badge: "إعلان شركة دهانات",
    imageUrl: "/images/crafts/craft-4.jpg",
    linkUrl: "/craftsmen?craft=%D8%AF%D9%87%D8%A7%D9%86%20%D9%88%D8%AF%D9%8A%D9%83%D9%88%D8%B1",
    ctaLabel: "اطلب الكتالوج",
    placement: "directory",
    craft: "دهان وديكور",
    city: "",
    active: true,
    sortOrder: 2,
  },
  {
    title: "توريد خامات السباكة والكهرباء المعتمدة بالضمان",
    advertiserName: "مؤسسة الأمل للتوريدات الهندسية",
    description: "مواسير حراري، خلاطات إيطالي، وأسلاك معتمدة بأسعار الجملة للعملاء والحرفيين.",
    badge: "شريك تجاري",
    imageUrl: "/images/crafts/craft-3.jpg",
    linkUrl: "/requests",
    ctaLabel: "احصل على عرض سعر",
    placement: "marketplace",
    craft: "",
    city: "",
    active: true,
    sortOrder: 3,
  },
];

type SeedCraftsman = {
  slug: string;
  name: string;
  craft: string;
  city: string;
  area: string;
  latOffset: number;
  lngOffset: number;
  phone: string;
  bio: string;
  description: string;
  years: number;
  priceFrom: number;
  plan: number;
  verified: boolean;
  featured: boolean;
  rating: number;
  reviews: number;
  jobs: number;
  response: number;
  avatar: string;
  cover: string;
  services: Array<[string, string, number, string]>;
  gallery: string[];
  comments: Array<[string, number, string]>;
};

const CRAFTSMEN: SeedCraftsman[] = [
  {
    slug: "amir-fathy",
    name: "أمير فتحي",
    craft: "نجارة",
    city: "القاهرة",
    area: "مدينة نصر",
    latOffset: 0.012,
    lngOffset: 0.095,
    phone: "01011223344",
    bio: "نجار أثاث بنفسي، خبرة 12 سنة في تفصيل المطابخ وغرف النوم.",
    description:
      "من غير ما أسلّم الرسمة على الأرض، بخشب الزان والأرو وبعمل تفصيلة على المقاس. تسليم في الموعد المتفق عليه، وتثبيت مجاني لأول أسبوع.",
    years: 12,
    priceFrom: 4500,
    plan: 4,
    verified: true,
    featured: true,
    rating: 48,
    reviews: 64,
    jobs: 210,
    response: 25,
    avatar: "/images/avatars/craftsman-3.jpg",
    cover: "/images/gallery/work-6.jpg",
    services: [
      ["تفصيل مطبخ كامل", "خشب زان وأرو مع تركيب إضاءة وأدراج سوفت كلوز.", 32000, "للمطبخ"],
      ["غرفة نوم كاملة", "سرير وكومدينو ودولاب بخشب مضغوط عالي الجودة.", 18500, "للغرفة"],
      ["ترميم أثاث قديم", "إصلاح الخشب، تغيير القماش، ودهان نهائي.", 900, "للقطعة"],
    ],
    gallery: ["/images/gallery/work-6.jpg", "/images/crafts/craft-5.jpg", "/images/crafts/craft-7.jpg"],
    comments: [
      ["محمود من المعادي", 5, "شغل نضيف والالتزام بالموعد مظبوط. عملت المطبخ كله معاه."],
      ["نورهان", 5, "تعامل راقي ورد سريع على واتساب. صلح لي المكتبة كمان."],
    ],
  },
  {
    slug: "omar-ragab",
    name: "عم رجب",
    craft: "نجارة",
    city: "القاهرة",
    area: "المعادي",
    latOffset: -0.082,
    lngOffset: 0.015,
    phone: "01099887766",
    bio: "نجار وتركيب بارتيشن وأبواب خشب بنفسي. تحب الشغل القديم يتظبط؟",
    description:
      "تركيب أبواب، تركيب بارتيشن، وإصلاح الأثاث. خبرة 18 سنة في شغل الديكور الداخلي.",
    years: 18,
    priceFrom: 1800,
    plan: 2,
    verified: true,
    featured: true,
    rating: 47,
    reviews: 41,
    jobs: 158,
    response: 40,
    avatar: "/images/avatars/craftsman-7.jpg",
    cover: "/images/gallery/work-2.jpg",
    services: [
      ["تركيب بارتيشن خشب", "قياس وتركيب مع عزل صوتي ممتاز.", 7800, "للمتر"],
      ["تفصيل باب خشب زان", "باب رئيسي أو غرف مع دهان أوستر.", 4500, "للباب"],
    ],
    gallery: ["/images/gallery/work-2.jpg", "/images/gallery/work-1.jpg"],
    comments: [["هالة", 5, "عم رجب ماشاء الله، شغله أمتن من الجاهز."]],
  },
  {
    slug: "sayed-shalaby",
    name: "سيد الشاذلي",
    craft: "دهان وديكور",
    city: "المنصورة",
    area: "حي الزهور",
    latOffset: 0.008,
    lngOffset: -0.012,
    phone: "01122334455",
    bio: "دهان وديكور حديث بألوان دافية وخطوط بسيطة.",
    description:
      "تشطيب شقق وفلل بألوان هادية، مع تنفيذ ديكور خفيف ومتكامل وتسليم نظيف في الموعد.",
    years: 9,
    priceFrom: 1200,
    plan: 2,
    verified: true,
    featured: false,
    rating: 46,
    reviews: 33,
    jobs: 96,
    response: 30,
    avatar: "/images/avatars/craftsman-5.jpg",
    cover: "/images/gallery/work-4.jpg",
    services: [
      ["دهان شقة كاملة", "دهان داخلي مع معجون وتجهيز.", 14500, "للشقة"],
      ["ديكور جداري", "تصميم وتنفيذ بانوهات خشب.", 4200, "للجدار"],
    ],
    gallery: ["/images/gallery/work-4.jpg", "/images/crafts/craft-4.jpg"],
    comments: [["عم أحمد", 5, "تشطيب نهائي نضيف جداً، والسعر معقول."]],
  },
  {
    slug: "mahmoud-samean",
    name: "محمود سمعان",
    craft: "تكييف وصيانة",
    city: "القاهرة",
    area: "مدينتي",
    latOffset: 0.06,
    lngOffset: 0.35,
    phone: "01033445566",
    bio: "فني تكييف وصيانة سبليت، شحن فريون متوفر، تركيب في نفس اليوم.",
    description:
      "تركيب وصيانة تكييف سبليت وشباك، فريون R32، تنظيف وفحص. ضمان على الشغل 6 شهور.",
    years: 7,
    priceFrom: 450,
    plan: 3,
    verified: true,
    featured: true,
    rating: 49,
    reviews: 88,
    jobs: 312,
    response: 15,
    avatar: "/images/avatars/craftsman-2.jpg",
    cover: "/images/gallery/work-3.jpg",
    services: [
      ["تركيب تكييف سبليت", "تركيب مع تمديدات نحاس وفاكيوم.", 2200, "للوحدة"],
      ["صيانة وفحص", "تنظيف وغسيل وشحن فريون وفحص تسريب.", 350, "للوحدة"],
    ],
    gallery: ["/images/gallery/work-3.jpg", "/images/crafts/craft-1.jpg"],
    comments: [
      ["سارة", 5, "اتصلت الساعة 11 وجالي الساعة 4 نفس اليوم. شغل محترم."],
      ["كريم", 5, "محمود بيفحص التكييف قبل ما يشتغل ويقولي السبب لو في تسريب. صادق."],
    ],
  },
  {
    slug: "fatma-el-sayed",
    name: "فاطمة السيد",
    craft: "خياطة وتفصيل",
    city: "القاهرة",
    area: "الزيتون",
    latOffset: 0.055,
    lngOffset: 0.065,
    phone: "01055667788",
    bio: "خياطة عبايات وفساتين، تعديل مقاسات بنفس اليوم.",
    description:
      "تفصيل عبايات وفساتين سهرة وتعديل ملابس. خبرة 9 سنين في التفصيل بالقياس.",
    years: 9,
    priceFrom: 350,
    plan: 1,
    verified: false,
    featured: false,
    rating: 45,
    reviews: 27,
    jobs: 74,
    response: 60,
    avatar: "/images/avatars/craftsman-1.jpg",
    cover: "/images/gallery/work-5.jpg",
    services: [
      ["تفصيل عباية", "قماش مع قياس دقيق.", 1400, "للقطعة"],
      ["تعديل مقاس", "تضييق أو توسيع أي قطعة.", 120, "للقطعة"],
    ],
    gallery: ["/images/gallery/work-5.jpg"],
    comments: [["مي", 5, "حريفة ومهذبة، والتعديلات دايماً مظبوطة."]],
  },
  {
    slug: "karim-abdelfattah",
    name: "كريم عبد الفتاح",
    craft: "حدادة ولحام",
    city: "طنطا",
    area: "حي السلام",
    latOffset: 0.011,
    lngOffset: 0.019,
    phone: "01066778899",
    bio: "حدادة ولحام — أبواب، حديد، سلالم، ومظلات.",
    description:
      "تصنيع أبواب حديد ومظلات وسلالم ودرابزين بقياس دقيق داخل الورشة.",
    years: 15,
    priceFrom: 900,
    plan: 2,
    verified: true,
    featured: false,
    rating: 46,
    reviews: 39,
    jobs: 141,
    response: 45,
    avatar: "/images/avatars/craftsman-9.jpg",
    cover: "/images/gallery/work-7.jpg",
    services: [
      ["باب حديد مخصص", "تصنيع وتركيب باب رئيسي.", 8500, "للباب"],
      ["مظلة حديد", "مظلات حدادة مع تظليل.", 6200, "للمتر"],
    ],
    gallery: ["/images/gallery/work-7.jpg", "/images/crafts/craft-8.jpg"],
    comments: [["طارق", 5, "حديد متين وشغل محترم، وسعره مظبوط."]],
  },
  {
    slug: "wael-nabil",
    name: "وائل نبيل",
    craft: "أجهزة منزلية",
    city: "القاهرة",
    area: "مدينة نصر",
    latOffset: 0.018,
    lngOffset: 0.11,
    phone: "01077889900",
    bio: "صيانة غسالات وثلاجات ومكيفات — في بيتك خلال 3 ساعات.",
    description:
      "صيانة وتصليح غسالة وثلاجة وسخان في نفس اليوم، مع ضمان 3 شهور.",
    years: 11,
    priceFrom: 250,
    plan: 1,
    verified: true,
    featured: false,
    rating: 44,
    reviews: 52,
    jobs: 240,
    response: 20,
    avatar: "/images/avatars/craftsman-4.jpg",
    cover: "/images/crafts/craft-6.jpg",
    services: [
      ["صيانة غسالة", "فحص وإصلاح المحرك أو لوحة التحكم.", 350, "للجهاز"],
      ["صيانة ثلاجة", "تسريب غاز أو كومبريسور.", 450, "للجهاز"],
    ],
    gallery: ["/images/crafts/craft-6.jpg"],
    comments: [["منى", 5, "وائل جه في نفس اليوم وأنقذ الغسالة."]],
  },
  {
    slug: "islam-reggab",
    name: "إسلام رجب",
    craft: "سباكة",
    city: "الإسكندرية",
    area: "سموحة",
    latOffset: 0.015,
    lngOffset: 0.03,
    phone: "01088990011",
    bio: "سباك — كشف تسريبات، تركيب خلاطات، وأعمال صرف صحي.",
    description:
      "كشف تسريبات بجهاز بدون كسر، تركيب أدوات صحية، وشبكة صرف.",
    years: 8,
    priceFrom: 300,
    plan: 2,
    verified: true,
    featured: false,
    rating: 45,
    reviews: 29,
    jobs: 88,
    response: 35,
    avatar: "/images/avatars/craftsman-8.jpg",
    cover: "/images/crafts/craft-2.jpg",
    services: [
      ["كشف تسريبات", "كشف بالجهاز بدون كسر البلاط.", 600, "للفحص"],
      ["تركيب خلاط", "تركيب وإصلاح الخلاطات والمرايا.", 350, "للقطعة"],
    ],
    gallery: ["/images/crafts/craft-2.jpg"],
    comments: [["أحمد", 5, "كشف التسريب في نص ساعة. محترم جداً."]],
  },
  {
    slug: "ahmed-fathy",
    name: "أحمد فتحي",
    craft: "كهرباء",
    city: "الجيزة",
    area: "الهرم",
    latOffset: -0.02,
    lngOffset: -0.05,
    phone: "01099001122",
    bio: "كهربائي معتمد — تمديدات، إنتركم، ولمبات ذكية.",
    description:
      "تمديدات كهرباء، توزيعات، إنتركم، وتحكم ذكي. شهادات أمان مع كل شغل.",
    years: 13,
    priceFrom: 400,
    plan: 3,
    verified: true,
    featured: true,
    rating: 48,
    reviews: 71,
    jobs: 265,
    response: 20,
    avatar: "/images/avatars/craftsman-6.jpg",
    cover: "/images/gallery/work-1.jpg",
    services: [
      ["تمديدات كهرباء", "تمديد شقة كاملة بأمان.", 12000, "للشقة"],
      ["إنتركم ذكي", "تركيب وتحكم من الموبايل.", 6500, "للنظام"],
    ],
    gallery: ["/images/gallery/work-1.jpg", "/images/crafts/craft-3.jpg"],
    comments: [["عبير", 5, "أمانة في الشغل وسلامة في الأسلاك."]],
  },
  {
    slug: "noha-sadek",
    name: "نهى صادق",
    craft: "تنظيف وصيانة",
    city: "الجيزة",
    area: "الشيخ زايد",
    latOffset: 0.03,
    lngOffset: -0.22,
    phone: "01011229988",
    bio: "تنظيف شامل للمنازل والمكاتب، تعقيم وتجهيز.",
    description:
      "تنظيف عميق قبل وبعد التسليم، تعقيم بالمواد الآمنة، وفرق مخصصة.",
    years: 6,
    priceFrom: 800,
    plan: 1,
    verified: false,
    featured: false,
    rating: 43,
    reviews: 19,
    jobs: 61,
    response: 90,
    avatar: "/images/avatars/craftsman-10.jpg",
    cover: "/images/crafts/craft-10.jpg",
    services: [["تنظيف شامل", "شقة أو فيلا بفريق متخصص.", 2200, "للزيارة"]],
    gallery: ["/images/crafts/craft-10.jpg"],
    comments: [["ريهام", 4, "شغل كويس جداً وتسليم سريع."]],
  },
];

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded() {
  if (!seedPromise) seedPromise = runSeed();
  return seedPromise;
}

async function runSeed() {
  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(20260210)`);

      // Seed taxonomy & ads idempotently even if older DB already had craftsmen
      const existingSpecs = await tx.select({ id: specialties.id }).from(specialties).limit(1);
      if (existingSpecs.length === 0) {
        await tx.insert(specialties).values(
          CRAFTS.map((c, idx) => ({
            name: c.key,
            slug: `craft-${idx + 1}`,
            icon: c.icon,
            photo: c.photo,
            description: `أفضل فنيين وحرفيي ${c.label} الموثّقين في مصر`,
            active: true,
            sortOrder: idx + 1,
          })),
        );
      }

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

      const existingAds = await tx.select({ id: ads.id }).from(ads).limit(1);
      if (existingAds.length === 0) {
        await tx.insert(ads).values(ADS_SEED);
      }

      // Materials market suppliers (idempotent)
      const existingMaterials = await tx
        .select({ id: ads.id })
        .from(ads)
        .where(eq(ads.placement, "materials"))
        .limit(1);
      if (existingMaterials.length === 0) {
        await tx.insert(ads).values([
          {
            title: "خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل",
            advertiserName: "معرض الدلتا للأخشاب",
            description: "ألواح زان روماني وأرو ومضغوط HMR مع خدمة التقطيع بالمقاس وتوصيل للورش.",
            badge: "مورد خامات معتمد",
            imageUrl: "/images/crafts/craft-5.jpg",
            linkUrl: "/materials",
            ctaLabel: "اطلب قائمة الأسعار",
            placement: "materials",
            craft: "نجارة",
            city: "القاهرة",
            active: true,
            sortOrder: 1,
          },
          {
            title: "مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل",
            advertiserName: "شركة البناء الحديث للتوريدات",
            description: "توريدات سباكة وكهرباء كاملة للمشروعات والشقق بأسعار الجملة وفواتير رسمية.",
            badge: "شركة توريدات",
            imageUrl: "/images/crafts/craft-2.jpg",
            linkUrl: "/materials",
            ctaLabel: "تواصل مع المورد",
            placement: "materials",
            craft: "سباكة",
            city: "",
            active: true,
            sortOrder: 2,
          },
        ]);
      }

      // Demo location consent + service ranges + warranty/discount samples
      const allRows = await tx.select().from(craftsmen);
      for (const row of allRows) {
        if (!row.serviceCities || row.serviceCities.length === 0) {
          await tx
            .update(craftsmen)
            .set({
              serviceCities: [row.city],
              serviceAreas: row.area ? [row.area] : [],
              locationConsent: true,
              showOnMap: true,
              serviceRadiusKm: 25,
            })
            .where(eq(craftsmen.id, row.id));
        }
      }
      const svcRows = await tx.select().from(services);
      for (let i = 0; i < svcRows.length; i++) {
        const s = svcRows[i];
        if (s.warrantyMonths === 0 && i % 2 === 0) {
          await tx.update(services).set({ warrantyMonths: 6 }).where(eq(services.id, s.id));
        }
        if (s.discountPercent === 0 && i % 5 === 0) {
          await tx.update(services).set({ discountPercent: 10 }).where(eq(services.id, s.id));
        }
      }

      // Demo confirmed booking for the craftsman calendar
      const existingBooking = await tx
        .select({ id: serviceRequests.id })
        .from(serviceRequests)
        .where(eq(serviceRequests.trackingCode, "HRF-2001"))
        .limit(1);
      if (existingBooking.length === 0 && allRows.length) {
        const target = allRows.find((c) => c.slug === "amir-fathy") ?? allRows[0];
        const customer = await tx
          .select({ id: users.id, name: users.name, phone: users.phone })
          .from(users)
          .where(eq(users.email, "sara@hirfa.eg"))
          .limit(1);
        const tomorrow = new Date(Date.now() + 86_400_000);
        const dateStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
        const [req] = await tx
          .insert(serviceRequests)
          .values({
            trackingCode: "HRF-2001",
            customerUserId: customer[0]?.id ?? null,
            customerName: customer[0]?.name ?? "سارة محمود",
            customerPhone: customer[0]?.phone ?? "01022334455",
            title: "ترميم دولاب خشب وتغيير المفصلات",
            craft: target.craft,
            city: target.city,
            area: target.area,
            description: "دولاب 4 ضلف محتاج تغيير مفصلات وضبط دهان.",
            budgetMin: 800,
            budgetMax: 1500,
            preferredDate: "بكرة الصبح",
            bookingAt: `${dateStr} 10:00`,
            status: "accepted",
            assignedCraftsmanId: target.id,
          })
          .returning();
        const [q] = await tx
          .insert(quotes)
          .values({
            requestId: req.id,
            craftsmanId: target.id,
            price: 1100,
            duration: "يوم واحد",
            notes: "شامل المفصلات وضبط الدهان.",
            includesMaterials: true,
            status: "accepted",
          })
          .returning();
        await tx
          .update(serviceRequests)
          .set({ acceptedQuoteId: q.id })
          .where(eq(serviceRequests.id, req.id));
      }

      // Ensure all new plans exist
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

      const existingUsers = await tx.select({ id: users.id }).from(users).limit(1);
      if (existingUsers.length > 0) {
        // Ensure demo customer exists
        const existingCustomer = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, "sara@hirfa.eg"))
          .limit(1);
        let customerId = existingCustomer[0]?.id;
        if (!customerId) {
          const [cust] = await tx
            .insert(users)
            .values({
              name: "سارة محمود",
              email: "sara@hirfa.eg",
              phone: "01022334455",
              passwordHash: hashPassword("hirfa1234"),
              role: "customer",
              city: "القاهرة",
              area: "مدينة نصر",
            })
            .returning();
          customerId = cust.id;
        }

        // Update existing craftsmen coordinates if they are still at default
        const allCraftsmen = await tx.select().from(craftsmen);
        for (const row of allCraftsmen) {
          const seedMatch = CRAFTSMEN.find((c) => c.slug === row.slug);
          if (seedMatch) {
            const coords = cityCoords(seedMatch.city);
            await tx
              .update(craftsmen)
              .set({
                lat: coords.lat + seedMatch.latOffset,
                lng: coords.lng + seedMatch.lngOffset,
                craft: seedMatch.craft,
                city: seedMatch.city,
              })
              .where(eq(craftsmen.id, row.id));
          }
        }

        const existingReq = await tx
          .select({ id: serviceRequests.id })
          .from(serviceRequests)
          .limit(1);
        if (existingReq.length === 0 && allCraftsmen.length >= 2) {
          const c1 = allCraftsmen.find((c) => c.slug === "amir-fathy") ?? allCraftsmen[0];
          const c2 = allCraftsmen.find((c) => c.slug === "omar-ragab") ?? allCraftsmen[1];

          const [req1] = await tx
            .insert(serviceRequests)
            .values({
              trackingCode: "HRF-1042",
              customerUserId: customerId,
              customerName: "سارة محمود",
              customerPhone: "01022334455",
              title: "تجديد مطبخ خشب وتركيب مفصلات سوفت كلوز",
              craft: "نجارة",
              city: "القاهرة",
              area: "مدينة نصر",
              description: "المطبخ مساحته 4 متر ومحتاج تغيير 6 مفصلات ودهان بابين متقشرين.",
              budgetMin: 1500,
              budgetMax: 3500,
              preferredDate: "هذا الأسبوع",
              attachments: ["/images/gallery/work-6.jpg"],
              status: "quoted",
            })
            .returning();

          await tx.insert(quotes).values([
            {
              requestId: req1.id,
              craftsmanId: c1.id,
              price: 2400,
              duration: "يومان عمل",
              notes: "شامل المفصلات الإيطالي السوفت كلوز والدهان وضمان 6 شهور.",
              includesMaterials: true,
              status: "pending",
            },
            {
              requestId: req1.id,
              craftsmanId: c2.id,
              price: 2100,
              duration: "3 أيام",
              notes: "معاينة مجانية في نفس اليوم والتركيب بالموقع.",
              includesMaterials: false,
              status: "pending",
            },
          ]);

          await tx.insert(serviceRequests).values({
            trackingCode: "HRF-1088",
            customerUserId: customerId,
            customerName: "سارة محمود",
            customerPhone: "01022334455",
            title: "صيانة وشحن تكييف سبليت 2.25 حصان",
            craft: "تكييف وصيانة",
            city: "القاهرة",
            area: "مدينة نصر",
            description: "التكييف بيسرب مية والتبريد ضعيف محتاج غسيل وشحن فريون.",
            budgetMin: 400,
            budgetMax: 900,
            preferredDate: "بكرة العصر",
            attachments: ["/images/crafts/craft-1.jpg"],
            status: "open",
          });

          await tx.insert(notifications).values({
            userId: customerId,
            title: "عرض سعر جديد على طلبك HRF-1042",
            body: `قدّم ${c1.name} عرض سعر بقيمة 2,400 ج.م لطلب تجديد المطبخ.`,
            link: "/account",
            type: "quote",
            isRead: false,
          });
        }

        const existingVerif = await tx
          .select({ id: verificationRequests.id })
          .from(verificationRequests)
          .limit(1);
        if (existingVerif.length === 0) {
          const unverified = allCraftsmen.find((c) => !c.verified);
          if (unverified) {
            await tx.insert(verificationRequests).values({
              craftsmanId: unverified.id,
              fullName: unverified.name,
              idNumberLast4: "4821",
              documentImage: unverified.avatarUrl,
              workImage: unverified.coverUrl,
              notes: "بطاقة شخصية سارية وصورة من الورشة للتوثيق.",
              status: "pending",
            });
          }
        }

        const existingRep = await tx.select({ id: reports.id }).from(reports).limit(1);
        if (existingRep.length === 0 && allCraftsmen[0]) {
          await tx.insert(reports).values({
            targetType: "craftsman",
            targetId: allCraftsmen[allCraftsmen.length - 1].id,
            craftsmanId: allCraftsmen[allCraftsmen.length - 1].id,
            reporterName: "مستخدم زائر",
            reporterPhone: "01100998877",
            reason: "رقم تليفون لا يخص صاحب الحرفة",
            details: "حاولت الاتصال مرتين والخط مغلق طول اليوم، يرجى المراجعة.",
            status: "open",
          });
        }

        return;
      }

      /* -------------------- Fresh Database Full Seed -------------------- */
      await tx.insert(siteSettings).values({ key: "site", value: DEFAULT_SETTINGS });

      const [admin] = await tx
        .insert(users)
        .values({
          name: "مالك المنصة",
          email: "admin@hirfa.eg",
          phone: "01001234567",
          passwordHash: hashPassword("hirfa1234"),
          role: "owner",
        })
        .returning();

      const [demoCustomer] = await tx
        .insert(users)
        .values({
          name: "سارة محمود",
          email: "sara@hirfa.eg",
          phone: "01022334455",
          passwordHash: hashPassword("hirfa1234"),
          role: "customer",
          city: "القاهرة",
          area: "مدينة نصر",
        })
        .returning();

      const planRows = await tx.select().from(plans);

      await tx.insert(staff).values([
        {
          ownerId: admin.id,
          name: "مها عبد الله",
          email: "maha@hirfa.eg",
          phone: "01000000001",
          role: "admin",
          permissions: [
            "profile.edit",
            "card.edit",
            "services.edit",
            "leads.view",
            "leads.manage",
            "quotes.manage",
            "reviews.reply",
            "reviews.moderate",
            "team.view",
            "analytics.view",
            "craftsmen.manage",
            "verifications.manage",
            "reports.manage",
          ],
          status: "active",
        },
        {
          ownerId: admin.id,
          name: "كريم سامي",
          email: "karim@hirfa.eg",
          phone: "01000000002",
          role: "sales",
          permissions: ["leads.view", "leads.manage", "quotes.manage", "reviews.reply", "analytics.view"],
          status: "active",
        },
        {
          ownerId: admin.id,
          name: "نورا حسن",
          email: "noura@hirfa.eg",
          phone: "01000000003",
          role: "editor",
          permissions: ["profile.edit", "services.edit", "card.edit", "leads.view"],
          status: "active",
        },
      ]);

      const insertedCraftsmen = [];

      for (const c of CRAFTSMEN) {
        const plan = planRows[c.plan] ?? planRows[0];
        const coords = cityCoords(c.city);
        const [owner] = await tx
          .insert(users)
          .values({
            name: c.name,
            email: `${c.slug}@hirfa.eg`,
            phone: c.phone,
            passwordHash: hashPassword("hirfa1234"),
            role: "craftsman",
            city: c.city,
            area: c.area,
            avatarUrl: c.avatar,
          })
          .returning();

        const [row] = await tx
          .insert(craftsmen)
          .values({
            userId: owner.id,
            slug: c.slug,
            name: c.name,
            craft: c.craft,
            city: c.city,
            area: c.area,
            lat: coords.lat + c.latOffset,
            lng: coords.lng + c.lngOffset,
            phone: c.phone,
            whatsapp: c.phone,
            bio: c.bio,
            description: c.description,
            yearsExperience: c.years,
            priceFrom: c.priceFrom,
            accountType: c.plan === 4 ? "company" : "individual",
            availability: DEFAULT_AVAILABILITY,
            planId: plan.id,
            status: "active",
            verified: c.verified,
            featured: c.featured,
            ratingTenths: c.rating,
            reviewsCount: c.reviews,
            jobsDone: c.jobs,
            responseMinutes: c.response,
            avatarUrl: c.avatar,
            coverUrl: c.cover,
            views: c.jobs * 3,
            featuredOrder: c.featured ? c.rating + plan.searchBoost : plan.searchBoost,
            createdAt: new Date(Date.now() - c.jobs * 86_400_000),
          })
          .returning();

        insertedCraftsmen.push(row);

        await tx.insert(subscriptions).values({
          craftsmanId: row.id,
          planId: plan.id,
          status: "active",
          startedAt: new Date(Date.now() - 120 * 86_400_000),
          endsAt: new Date(Date.now() + 240 * 86_400_000),
          autoRenew: true,
        });

        await tx.insert(cardDesigns).values({
          craftsmanId: row.id,
          template: c.featured ? "night" : "atelier",
          bgStart: c.plan >= 3 ? "#101a2e" : "#1b1611",
          bgEnd: c.plan >= 3 ? "#1c2c4a" : "#2e2418",
          accent: plan.accent,
          textColor: "#f7f2e8",
          font: c.featured ? "reem" : "plex",
          icon: c.craft === "نجارة" ? "hammer" : c.craft === "كهرباء" ? "plug" : "wrench",
          pattern: "dots",
          tagline: c.bio.slice(0, 70),
        });

        await tx.insert(services).values(
          c.services.map(([title, description, price, unit], i) => ({
            craftsmanId: row.id,
            title,
            description,
            price,
            unit,
            duration: i === 0 ? "يحدد بعد المعاينة" : "خلال يومين",
            imageUrl: c.gallery[i % Math.max(1, c.gallery.length)] ?? "",
            sortOrder: i,
          })),
        );

        if (c.gallery.length) {
          await tx.insert(gallery).values(
            c.gallery.map((url, i) => ({
              craftsmanId: row.id,
              mediaType: "image",
              url,
              caption: i === 0 ? "من أعمالنا" : "تفاصيل الشغل",
              sortOrder: i,
            })),
          );
        }

        await tx.insert(reviews).values(
          c.comments.map(([authorName, rating, comment], i) => ({
            craftsmanId: row.id,
            verifiedJob: i === 0,
            authorName,
            rating,
            comment,
            status: "published",
            reply: i === 0 ? "شكراً لثقتك، نورتنا وتحت أمرك دايماً 🌿" : "",
            createdAt: new Date(Date.now() - (i + 2) * 5 * 86_400_000),
          })),
        );
      }

      // Seed Marketplace Requests, Quotes, Verification & Notifications
      if (insertedCraftsmen.length >= 2) {
        const c1 = insertedCraftsmen[0];
        const c2 = insertedCraftsmen[1];

        const [req1] = await tx
          .insert(serviceRequests)
          .values({
            trackingCode: "HRF-1042",
            customerUserId: demoCustomer.id,
            customerName: demoCustomer.name,
            customerPhone: demoCustomer.phone,
            title: "تجديد مطبخ خشب وتركيب مفصلات سوفت كلوز",
            craft: "نجارة",
            city: "القاهرة",
            area: "مدينة نصر",
            description: "المطبخ مساحته 4 متر ومحتاج تغيير 6 مفصلات ودهان بابين متقشرين.",
            budgetMin: 1500,
            budgetMax: 3500,
            preferredDate: "هذا الأسبوع",
            attachments: ["/images/gallery/work-6.jpg"],
            status: "quoted",
          })
          .returning();

        await tx.insert(quotes).values([
          {
            requestId: req1.id,
            craftsmanId: c1.id,
            price: 2400,
            duration: "يومان عمل",
            notes: "شامل المفصلات الإيطالي السوفت كلوز والدهان وضمان 6 شهور.",
            includesMaterials: true,
            status: "pending",
          },
          {
            requestId: req1.id,
            craftsmanId: c2.id,
            price: 2100,
            duration: "3 أيام",
            notes: "معاينة مجانية في نفس اليوم والتركيب بالموقع.",
            includesMaterials: false,
            status: "pending",
          },
        ]);

        await tx.insert(serviceRequests).values({
          trackingCode: "HRF-1088",
          customerUserId: demoCustomer.id,
          customerName: demoCustomer.name,
          customerPhone: demoCustomer.phone,
          title: "صيانة وشحن تكييف سبليت 2.25 حصان",
          craft: "تكييف وصيانة",
          city: "القاهرة",
          area: "مدينة نصر",
          description: "التكييف بيسرب مية والتبريد ضعيف محتاج غسيل وشحن فريون.",
          budgetMin: 400,
          budgetMax: 900,
          preferredDate: "بكرة العصر",
          attachments: ["/images/crafts/craft-1.jpg"],
          status: "open",
        });

        await tx.insert(notifications).values({
          userId: demoCustomer.id,
          title: "عرض سعر جديد على طلبك HRF-1042",
          body: `قدّم ${c1.name} عرض سعر بقيمة 2,400 ج.م لطلب تجديد المطبخ.`,
          link: "/account",
          type: "quote",
          isRead: false,
        });

        const unverified = insertedCraftsmen.find((c) => !c.verified);
        if (unverified) {
          await tx.insert(verificationRequests).values({
            craftsmanId: unverified.id,
            fullName: unverified.name,
            idNumberLast4: "4821",
            documentImage: unverified.avatarUrl,
            workImage: unverified.coverUrl,
            notes: "بطاقة شخصية سارية وصورة من الورشة للتوثيق.",
            status: "pending",
          });
        }

        await tx.insert(reports).values({
          targetType: "craftsman",
          targetId: insertedCraftsmen[insertedCraftsmen.length - 1].id,
          craftsmanId: insertedCraftsmen[insertedCraftsmen.length - 1].id,
          reporterName: "مستخدم زائر",
          reporterPhone: "01100998877",
          reason: "رقم تليفون لا يخص صاحب الحرفة",
          details: "حاولت الاتصال مرتين والخط مغلق طول اليوم، يرجى المراجعة.",
          status: "open",
        });
      }
    });
  } catch (error) {
    console.error("seed failed", error);
  }
}
