/**
 * ملف الحِرف — المصدر الوحيد لقائمة التخصصات في الموقع.
 *
 * لإضافة حِرفة جديدة: انسخ أي عنصر من القائمة تحت، غيّر بياناته، واحفظ الملف ثم أعد نشر الموقع.
 * عند تشغيل الموقع تُضاف الحِرفة تلقائيًا إلى قاعدة البيانات (جدول specialties) وتظهر في:
 * نموذج تسجيل الحرفي، البحث، صفحة الدليل، ولوحة التحكم — بدون فتح Supabase.
 *
 * الحقول:
 *  - name:  اسم الحِرفة كما يظهر للعملاء (لا تغيّره بعد أن يسجّل به حرفيون، لأنه محفوظ في ملفاتهم).
 *  - slug:  معرّف لاتيني ثابت وفريد (حروف صغيرة وشرطات فقط). لا تغيّره بعد النشر.
 *  - icon:  اسم أيقونة من القائمة CraftIcon بالأسفل.
 *  - photo: صورة الغلاف الافتراضية — ضع الصورة في public/images/crafts ثم اكتب مسارها.
 *  - description: (اختياري) وصف قصير يظهر في صفحة التخصص.
 *  - active: (اختياري) اكتب false لإخفاء الحِرفة من الموقع بدون حذفها.
 *
 * الترتيب في هذه القائمة هو ترتيب الظهور في الموقع.
 */

export type CraftIcon =
  | "hammer"
  | "wrench"
  | "drop"
  | "plug"
  | "snowflake"
  | "roller"
  | "scissors"
  | "anvil"
  | "tile"
  | "sparkles"
  | "tools"
  | "leaf"
  | "hardhat"
  | "home"
  | "building"
  | "gear"
  | "palette"
  | "camera"
  | "briefcase"
  | "zap"
  | "sun";

export type CraftDefinition = {
  name: string;
  slug: string;
  icon: CraftIcon;
  photo: string;
  description?: string;
  active?: boolean;
};

export const CRAFT_DEFINITIONS: CraftDefinition[] = [
  { name: "نجارة", slug: "craft-1", icon: "hammer", photo: "/images/crafts/craft-5.jpg" },
  { name: "سباكة", slug: "craft-2", icon: "drop", photo: "/images/crafts/craft-2.jpg" },
  { name: "كهرباء", slug: "craft-3", icon: "plug", photo: "/images/crafts/craft-3.jpg" },
  { name: "تكييف وصيانة", slug: "craft-4", icon: "snowflake", photo: "/images/crafts/craft-1.jpg" },
  { name: "دهان وديكور", slug: "craft-5", icon: "roller", photo: "/images/crafts/craft-4.jpg" },
  { name: "خياطة وتفصيل", slug: "craft-6", icon: "scissors", photo: "/images/crafts/craft-7.jpg" },
  { name: "حدادة ولحام", slug: "craft-7", icon: "anvil", photo: "/images/crafts/craft-8.jpg" },
  { name: "أجهزة منزلية", slug: "craft-8", icon: "wrench", photo: "/images/crafts/craft-6.jpg" },
  { name: "سيراميك وبلاط", slug: "craft-9", icon: "tile", photo: "/images/crafts/craft-9.jpg" },
  { name: "تنظيف وصيانة", slug: "craft-10", icon: "sparkles", photo: "/images/crafts/craft-10.jpg" },

  // مثال لإضافة حِرفة جديدة — احذف علامتي التعليق وعدّل البيانات:
  // {
  //   name: "ألوميتال ومطابخ",
  //   slug: "aluminium-kitchens",
  //   icon: "building",
  //   photo: "/images/crafts/craft-9.jpg",
  //   description: "تصنيع وتركيب شبابيك ومطابخ الألوميتال.",
  // },
];
