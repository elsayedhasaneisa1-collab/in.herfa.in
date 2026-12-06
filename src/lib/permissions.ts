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
  | "security.view"
  | "admins.manage";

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
      { key: "security.view", label: "السجل الأمني", hint: "محاولات الدخول والطلبات المرفوضة" },
      { key: "admins.manage", label: "إدارة المدراء", hint: "إنشاء المدراء ومنح صلاحياتهم (للمالك فقط)" },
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
  if (!granted) return false;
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
      return "craftsman";
  }
}

/** Keys that only make sense for the platform team (never for a craftsman workspace). */
export const PLATFORM_ONLY_KEYS: PermissionKey[] = [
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
  "security.view",
  "admins.manage",
  "analytics.view",
];

/** Keys the owner alone may ever hold. */
export const OWNER_ONLY_KEYS: PermissionKey[] = ["admins.manage", "payment_methods.manage"];

export const WORKSPACE_PERMISSION_KEYS: PermissionKey[] = [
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

/** Keys a craftsman may hand to a team member — team and subscription stay with the account owner. */
export const DELEGABLE_WORKSPACE_KEYS: PermissionKey[] = WORKSPACE_PERMISSION_KEYS.filter(
  (key) => !["team.view", "team.manage", "subscription.manage"].includes(key),
);

export const CRAFTSMAN_DEFAULT_PERMISSIONS: PermissionKey[] = [...WORKSPACE_PERMISSION_KEYS];

export const MODERATOR_DEFAULT_PERMISSIONS: PermissionKey[] = [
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
  const granted = (params.staffPermissions ?? []) as PermissionKey[];

  if (role === "owner") return ALL_PERMISSIONS;
  if (role === "admin" || role === "moderator") {
    return granted
      .filter((p): p is PermissionKey => (ALL_PERMISSIONS as string[]).includes(p))
      .filter((p) => !OWNER_ONLY_KEYS.includes(p));
  }
  if (role === "craftsman") {
    return Array.from(new Set([...CRAFTSMAN_DEFAULT_PERMISSIONS, ...granted]));
  }
  return [];
}

/** Owner-only permissions are never assignable through a team invite or edit. */
export function sanitizeGrantedPermissions(_role: string, keys: string[]): PermissionKey[] {
  return keys
    .filter((key): key is PermissionKey => (ALL_PERMISSIONS as string[]).includes(key))
    .filter((key) => !OWNER_ONLY_KEYS.includes(key));
}
