/**
 * Permission catalogue for the workspace team.
 * The platform owner (and workspace owners) can grant / revoke any of these
 * keys at any moment from the "الطاقم" screen.
 */
export type PermissionKey =
  | "profile.edit"
  | "card.edit"
  | "services.edit"
  | "leads.view"
  | "leads.manage"
  | "quotes.manage"
  | "reviews.reply"
  | "team.view"
  | "team.manage"
  | "subscription.manage"
  | "analytics.view"
  | "plans.manage"
  | "accounts.activate"
  | "craftsmen.manage"
  | "verifications.manage"
  | "users.manage"
  | "requests.manage"
  | "taxonomy.manage"
  | "ads.manage"
  | "reports.manage"
  | "reviews.moderate"
  | "settings.manage"
  /* platform (owner/admin) only */
  | "payments.manage"
  | "payment_methods.manage"
  | "market.manage"
  | "support.manage"
  | "security.view"
  | "admins.manage"
  | "footer.manage";

export const PERMISSION_GROUPS: Array<{
  group: string;
  items: Array<{ key: PermissionKey; label: string; hint: string }>;
}> = [
  {
    group: "المحتوى والملف",
    items: [
      { key: "profile.edit", label: "تعديل بيانات الحرفي", hint: "الاسم، التخصص، الوصف، المعرض ومواعيد التوفر" },
      { key: "services.edit", label: "إدارة الخدمات والأسعار", hint: "إضافة وتعديل الخدمات المعروضة" },
      { key: "card.edit", label: "تصميم بطاقة الحرفي", hint: "الألوان، الخط، الأيقونة، تحميل PNG" },
    ],
  },
  {
    group: "الطلبات وعروض الأسعار",
    items: [
      { key: "leads.view", label: "عرض الطلبات", hint: "الاطلاع على طلبات العملاء الواردة" },
      { key: "leads.manage", label: "إدارة الطلبات", hint: "تغيير حالة الطلب والتواصل مع العميل" },
      { key: "quotes.manage", label: "تقديم عروض الأسعار", hint: "تصفح طلبات السوق وإرسال عروض سعر" },
    ],
  },
  {
    group: "الجمهور",
    items: [
      { key: "reviews.reply", label: "الرد على التقييمات", hint: "كتابة ردود على تقييمات العملاء" },
      { key: "reviews.moderate", label: "مراجعة التقييمات", hint: "نشر أو إخفاء أي تقييم على المنصة" },
    ],
  },
  {
    group: "الإدارة والمنصة",
    items: [
      { key: "team.view", label: "عرض الطاقم", hint: "الاطلاع على أعضاء الفريق" },
      { key: "team.manage", label: "إدارة الطاقم", hint: "إضافة أعضاء وتحديد صلاحياتهم" },
      { key: "subscription.manage", label: "إدارة الاشتراك", hint: "ترقية أو تغيير خطة الاشتراك" },
      { key: "analytics.view", label: "عرض الإحصائيات", hint: "مشاهدات الملف، الطلبات، التحويل" },
      { key: "plans.manage", label: "إدارة خطط الاشتراك", hint: "إضافة وتعديل الخطط والأسعار" },
      { key: "accounts.activate", label: "مراجعة وتفعيل الحسابات", hint: "قبول أو رفض طلب إنشاء الحساب فقط، بدون منح توثيق أو تغيير اشتراك" },
      { key: "craftsmen.manage", label: "إدارة الحرفيين", hint: "توثيق الحسابات وترتيب الواجهة" },
      { key: "verifications.manage", label: "مراجعة التوثيق", hint: "قبول أو رفض طلبات توثيق الحرفيين" },
      { key: "users.manage", label: "إدارة العملاء والحظر", hint: "إدارة حسابات العملاء والحرفيين وحظر المخالفين" },
      { key: "requests.manage", label: "إدارة طلبات السوق", hint: "متابعة طلبات الخدمات وعروض الأسعار" },
      { key: "taxonomy.manage", label: "التخصصات والمحافظات", hint: "إضافة وتعديل التخصصات والمحافظات والمناطق" },
      { key: "ads.manage", label: "إدارة الإعلانات", hint: "إعلانات المحلات والشركات على المنصة" },
      { key: "reports.manage", label: "إدارة البلاغات", hint: "مراجعة البلاغات ومكافحة الحسابات الوهمية" },
      { key: "settings.manage", label: "إعدادات المنصة", hint: "الهوية، الألوان، الشروط، السياسات" },
      { key: "payments.manage", label: "مراجعة المدفوعات", hint: "اعتماد أو رفض إيصالات الاشتراك" },
      { key: "payment_methods.manage", label: "وسائل الدفع", hint: "أرقام محافظ فودافون وإتصالات" },
      { key: "market.manage", label: "إدارة سوق المنتجات", hint: "مراجعة المنتجات وحذف المخالف وإدارة الطلبات والأرباح" },
      { key: "support.manage", label: "الشكاوي والاقتراحات والباحثين عن عمل", hint: "متابعة الرسائل وإخفاء أو حذف أي عنصر" },
      { key: "security.view", label: "السجل الأمني", hint: "محاولات الدخول والطلبات المرفوضة" },
      { key: "admins.manage", label: "إدارة المدراء", hint: "إنشاء المدراء ومنح صلاحياتهم (للمالك فقط)" },
      { key: "footer.manage", label: "التحكم في الفوتر", hint: "محتوى وروابط تذييل الموقع (للمالك فقط)" },
    ],
  },
];

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_GROUPS.flatMap((g) =>
  g.items.map((i) => i.key),
);

export const PERMISSION_LABELS: Record<string, string> = Object.fromEntries(
  PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => [i.key, i.label])),
);

export const ROLES = [
  { key: "owner", label: "مالك", hint: "كل الصلاحيات" },
  { key: "admin", label: "مدير", hint: "كل الصلاحيات ما عدا إعدادات المنصة" },
  { key: "editor", label: "محرر محتوى", hint: "تعديل المحتوى والخدمات" },
  { key: "sales", label: "مبيعات", hint: "متابعة الطلبات وعروض الأسعار" },
  { key: "viewer", label: "مشاهدة فقط", hint: "اطلاع على البيانات بدون تعديل" },
] as const;

export type RoleKey = (typeof ROLES)[number]["key"];

export const ROLE_DEFAULTS: Record<RoleKey, PermissionKey[]> = {
  owner: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS.filter(
    (p) => p !== "settings.manage" && p !== "plans.manage" && p !== "team.manage",
  ),
  editor: ["profile.edit", "services.edit", "card.edit", "leads.view", "reviews.reply"],
  sales: ["leads.view", "leads.manage", "quotes.manage", "reviews.reply", "analytics.view"],
  viewer: ["leads.view", "analytics.view"],
};

export function roleDefaults(role: string): PermissionKey[] {
  if (role in ROLE_DEFAULTS) return ROLE_DEFAULTS[role as RoleKey];
  return ROLE_DEFAULTS.viewer;
}

export function hasPermission(
  granted: string[] | null | undefined,
  key: PermissionKey,
): boolean {
  if (!Array.isArray(granted)) return false;
  return granted.includes(key);
}


/* ------------------------------------------------------------------ */
/* Platform RBAC                                                       */
/* ------------------------------------------------------------------ */

/**
 * OWNER  — every permission, the only role that can create admins.
 * ADMIN  — platform staff with exactly the permissions the owner granted.
 * MODERATOR — limited staff (defaults to moderation keys only).
 * CRAFTSMAN — owns one workspace (profile/services/quotes/subscription).
 * CUSTOMER — own account, requests, favorites.
 * GUEST — public read-only.
 */
export const PLATFORM_ROLES = ["owner", "admin", "moderator", "craftsman", "customer"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

/** Legacy rows used `admin` for the owner and `staff` for team members. */
export function normalizeRole(role: string | null | undefined): PlatformRole {
  switch ((role ?? "").toLowerCase()) {
    case "owner":
      return "owner";
    case "admin":
      return "admin";
    case "moderator":
    case "staff":
      return "moderator";
    case "craftsman":
      return "craftsman";
    case "customer":
      return "customer";
    default:
      return "customer";
  }
}

/** Keys that only make sense for the platform team (never for a craftsman workspace). */
export const PLATFORM_ONLY_KEYS: PermissionKey[] = [
  "accounts.activate",
  "plans.manage",
  "craftsmen.manage",
  "settings.manage",
  "users.manage",
  "verifications.manage",
  "requests.manage",
  "taxonomy.manage",
  "ads.manage",
  "reports.manage",
  "reviews.moderate",
  "payments.manage",
  "payment_methods.manage",
  "market.manage",
  "support.manage",
  "security.view",
  "admins.manage",
  "analytics.view",
  "footer.manage",
];

/** Keys the owner alone may ever hold. */
export const OWNER_ONLY_KEYS: PermissionKey[] = ["admins.manage", "payment_methods.manage", "footer.manage"];

export const CRAFTSMAN_DEFAULT_PERMISSIONS: PermissionKey[] = [
  "profile.edit",
  "card.edit",
  "services.edit",
  "leads.view",
  "leads.manage",
  "quotes.manage",
  "reviews.reply",
  "team.view",
  "team.manage",
  "subscription.manage",
  "analytics.view",
];

export const DELEGABLE_WORKSPACE_KEYS: PermissionKey[]=CRAFTSMAN_DEFAULT_PERMISSIONS.filter(k=>!["team.manage","team.view","subscription.manage"].includes(k));
export const MODERATOR_DEFAULT_PERMISSIONS: PermissionKey[] = [
  "accounts.activate",
  "craftsmen.manage",
  "verifications.manage",
  "reports.manage",
  "reviews.moderate",
  "requests.manage",
  "users.manage",
];

/**
 * Resolve the effective permission set for a signed-in user.
 * Admin / moderator permissions always come from the server-side staff row,
 * so a compromised client can never escalate its own privileges.
 */
export function resolvePermissions(params: {
  role: string;
  staffPermissions?: string[] | null;
  workspaceMember?: boolean;
}): PermissionKey[] {
  const role = normalizeRole(params.role);
  // A malformed jsonb row (object/string instead of an array) must never crash a page.
  const granted = (Array.isArray(params.staffPermissions) ? params.staffPermissions : []) as PermissionKey[];

  if (role === "owner") return ALL_PERMISSIONS;
  if (role === "admin" || role === "moderator") {
    return granted.filter(p => ALL_PERMISSIONS.includes(p) && !OWNER_ONLY_KEYS.includes(p));
  }
  if (role === "craftsman") return [...CRAFTSMAN_DEFAULT_PERMISSIONS];
  return [];
}

/** Owner grants may never include owner-only keys for somebody else. */
export function sanitizeGrantedPermissions(role: string, keys: string[]): PermissionKey[] {
  const clean = keys.filter((k): k is PermissionKey =>
    (ALL_PERMISSIONS as string[]).includes(k),
  );
  return clean.filter((k) => !OWNER_ONLY_KEYS.includes(k));
}
