import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export type CraftsmanAvailability = {
  days: string[];
  from: string;
  to: string;
  availableNow: boolean;
  emergency24h: boolean;
  note: string;
};

export const DEFAULT_AVAILABILITY: CraftsmanAvailability = {
  days: ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"],
  from: "09:00",
  to: "21:00",
  availableNow: true,
  emergency24h: false,
  note: "",
};

/* ------------------------------------------------------------------ */
/* Users & sessions                                                     */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  /** admin | craftsman | staff | customer */
  role: text("role").notNull().default("craftsman"),
  /** active | banned */
  status: text("status").notNull().default("active"),
  city: text("city").notNull().default(""),
  area: text("area").notNull().default(""),
  avatarUrl: text("avatar_url").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Team members + permissions                                           */
/* ------------------------------------------------------------------ */

export const staff = pgTable(
  "staff",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    role: text("role").notNull().default("viewer"),
    permissions: jsonb("permissions")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    status: text("status").notNull().default("active"),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("staff_owner_idx").on(table.ownerId)],
);

/* ------------------------------------------------------------------ */
/* Taxonomy: Specialties & Governorates / Areas                         */
/* ------------------------------------------------------------------ */

export const specialties = pgTable("specialties", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  icon: text("icon").notNull().default("tools"),
  photo: text("photo").notNull().default("/images/crafts/craft-1.jpg"),
  description: text("description").notNull().default(""),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  governorate: text("governorate").notNull().unique(),
  areas: jsonb("areas")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  lat: doublePrecision("lat").notNull().default(30.0444),
  lng: doublePrecision("lng").notNull().default(31.2357),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

/* ------------------------------------------------------------------ */
/* Subscription plans                                                   */
/* ------------------------------------------------------------------ */

export const plans = pgTable("plans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  /** craftsman | featured | company */
  category: text("category").notNull().default("craftsman"),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  price: integer("price").notNull().default(0),
  /** month | year | once */
  period: text("period").notNull().default("month"),
  features: jsonb("features")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  badge: text("badge").notNull().default(""),
  accent: text("accent").notNull().default("#c8553d"),
  maxPhotos: integer("max_photos").notNull().default(3),
  maxVideos: integer("max_videos").notNull().default(2),
  maxServices: integer("max_services").notNull().default(3),
  teamSeats: integer("team_seats").notNull().default(0),
  searchBoost: integer("search_boost").notNull().default(0),
  analytics: boolean("analytics").notNull().default(false),
  customCard: boolean("custom_card").notNull().default(true),
  prioritySupport: boolean("priority_support").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    planId: integer("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("active"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    autoRenew: boolean("auto_renew").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("subs_craftsman_idx").on(table.craftsmanId)],
);

/* ------------------------------------------------------------------ */
/* Craftsmen                                                            */
/* ------------------------------------------------------------------ */

export const craftsmen = pgTable(
  "craftsmen",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    craft: text("craft").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull().default(""),
    lat: doublePrecision("lat").notNull().default(30.0444),
    lng: doublePrecision("lng").notNull().default(31.2357),
    /** craftsman consented to approximate map presence; exact coords never public */
    locationConsent: boolean("location_consent").notNull().default(false),
    showOnMap: boolean("show_on_map").notNull().default(true),
    serviceRadiusKm: integer("service_radius_km").notNull().default(25),
    serviceCities: jsonb("service_cities")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    serviceAreas: jsonb("service_areas")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    holidays: jsonb("holidays")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    phone: text("phone").notNull().default(""),
    whatsapp: text("whatsapp").notNull().default(""),
    bio: text("bio").notNull().default(""),
    description: text("description").notNull().default(""),
    yearsExperience: integer("years_experience").notNull().default(1),
    priceFrom: integer("price_from").notNull().default(0),
    /** individual | company */
    accountType: text("account_type").notNull().default("individual"),
    availability: jsonb("availability")
      .$type<CraftsmanAvailability>()
      .notNull()
      .default(
        sql`'{"days":["السبت","الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس"],"from":"09:00","to":"21:00","availableNow":true,"emergency24h":false,"note":""}'::jsonb`,
      ),
    planId: integer("plan_id").references(() => plans.id, { onDelete: "set null" }),
    /** active | pending | suspended | banned */
    status: text("status").notNull().default("active"),
    verified: boolean("verified").notNull().default(false),
    featured: boolean("featured").notNull().default(false),
    /** rating stored in tenths, 47 => 4.7 */
    ratingTenths: integer("rating_tenths").notNull().default(0),
    reviewsCount: integer("reviews_count").notNull().default(0),
    jobsDone: integer("jobs_done").notNull().default(0),
    responseMinutes: integer("response_minutes").notNull().default(60),
    avatarUrl: text("avatar_url").notNull().default(""),
    coverUrl: text("cover_url").notNull().default(""),
    views: integer("views").notNull().default(0),
    featuredOrder: integer("featured_order").notNull().default(0),
    referredById: integer("referred_by_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("craftsmen_city_idx").on(table.city),
    index("craftsmen_craft_idx").on(table.craft),
    index("craftsmen_status_idx").on(table.status),
  ],
);

/* ------------------------------------------------------------------ */
/* Services, gallery, reviews, direct leads                             */
/* ------------------------------------------------------------------ */

export const services = pgTable(
  "services",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    price: integer("price").notNull().default(0),
    unit: text("unit").notNull().default("للقطعة"),
    duration: text("duration").notNull().default(""),
    discountPercent: integer("discount_percent").notNull().default(0),
    warrantyMonths: integer("warranty_months").notNull().default(0),
    imageUrl: text("image_url").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("services_craftsman_idx").on(table.craftsmanId)],
);

export const gallery = pgTable(
  "gallery",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    /** image | video */
    mediaType: text("media_type").notNull().default("image"),
    url: text("url").notNull(),
    /** optional "before" photo for before/after pairs */
    beforeUrl: text("before_url").notNull().default(""),
    thumbnailUrl: text("thumbnail_url").notNull().default(""),
    caption: text("caption").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("gallery_craftsman_idx").on(table.craftsmanId)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    requestId: integer("request_id"),
    verifiedJob: boolean("verified_job").notNull().default(false),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull().default(5),
    comment: text("comment").notNull().default(""),
    status: text("status").notNull().default("published"),
    reply: text("reply").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("reviews_craftsman_idx").on(table.craftsmanId)],
);

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    customerUserId: integer("customer_user_id").references(() => users.id, { onDelete: "set null" }),
    trackingCode: text("tracking_code").notNull().default(""),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    area: text("area").notNull().default(""),
    preferredDate: text("preferred_date").notNull().default(""),
    message: text("message").notNull().default(""),
    attachments: jsonb("attachments")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    /** problem photos auto-purge after this instant (admin-controlled TTL) */
    attachmentsExpireAt: timestamp("attachments_expire_at", { withTimezone: true }),
    serviceId: integer("service_id"),
    source: text("source").notNull().default("profile"),
    status: text("status").notNull().default("new"),
    handledBy: integer("handled_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("leads_craftsman_idx").on(table.craftsmanId)],
);

/* ------------------------------------------------------------------ */
/* Marketplace Service Requests & Quotes                                */
/* ------------------------------------------------------------------ */

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: serial("id").primaryKey(),
    trackingCode: text("tracking_code").notNull().unique(),
    customerUserId: integer("customer_user_id").references(() => users.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    title: text("title").notNull(),
    craft: text("craft").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull().default(""),
    description: text("description").notNull().default(""),
    budgetMin: integer("budget_min").notNull().default(0),
    budgetMax: integer("budget_max").notNull().default(0),
    preferredDate: text("preferred_date").notNull().default(""),
    /** confirmed visit slot after accepting a quote: "2026-02-14 10:00" */
    bookingAt: text("booking_at").notNull().default(""),
    isUrgent: boolean("is_urgent").notNull().default(false),
    isGroup: boolean("is_group").notNull().default(false),
    groupCount: integer("group_count").notNull().default(1),
    attachments: jsonb("attachments")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    /** problem photos auto-purge after this instant (admin-controlled TTL) */
    attachmentsExpireAt: timestamp("attachments_expire_at", { withTimezone: true }),
    /** open | quoted | accepted | in_progress | completed | cancelled */
    status: text("status").notNull().default("open"),
    acceptedQuoteId: integer("accepted_quote_id"),
    assignedCraftsmanId: integer("assigned_craftsman_id").references(() => craftsmen.id, {
      onDelete: "set null",
    }),
    reviewed: boolean("reviewed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sreq_craft_idx").on(table.craft),
    index("sreq_city_idx").on(table.city),
    index("sreq_status_idx").on(table.status),
  ],
);

export const quotes = pgTable(
  "quotes",
  {
    id: serial("id").primaryKey(),
    requestId: integer("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    price: integer("price").notNull(),
    duration: text("duration").notNull().default(""),
    notes: text("notes").notNull().default(""),
    includesMaterials: boolean("includes_materials").notNull().default(false),
    /** pending | accepted | rejected */
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("quotes_request_idx").on(table.requestId),
    index("quotes_craftsman_idx").on(table.craftsmanId),
  ],
);

/* ------------------------------------------------------------------ */
/* Verification Requests, Reports, Ads, Notifications                   */
/* ------------------------------------------------------------------ */

export const verificationRequests = pgTable(
  "verification_requests",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    idNumberLast4: text("id_number_last4").notNull().default(""),
    documentImage: text("document_image").notNull().default(""),
    workImage: text("work_image").notNull().default(""),
    notes: text("notes").notNull().default(""),
    /** pending | approved | rejected */
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (table) => [index("verif_craftsman_idx").on(table.craftsmanId)],
);

export const reports = pgTable(
  "reports",
  {
    id: serial("id").primaryKey(),
    /** craftsman | review | request */
    targetType: text("target_type").notNull().default("craftsman"),
    targetId: integer("target_id").notNull(),
    craftsmanId: integer("craftsman_id").references(() => craftsmen.id, { onDelete: "set null" }),
    reporterUserId: integer("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
    reporterName: text("reporter_name").notNull(),
    reporterPhone: text("reporter_phone").notNull().default(""),
    reason: text("reason").notNull(),
    details: text("details").notNull().default(""),
    /** open | reviewing | resolved | dismissed */
    status: text("status").notNull().default("open"),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("reports_status_idx").on(table.status)],
);

export const ads = pgTable(
  "ads",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    advertiserName: text("advertiser_name").notNull(),
    description: text("description").notNull().default(""),
    badge: text("badge").notNull().default("إعلان مموّل"),
    imageUrl: text("image_url").notNull().default(""),
    linkUrl: text("link_url").notNull().default("#"),
    ctaLabel: text("cta_label").notNull().default("تصفح العرض"),
    /** home | directory | marketplace */
    placement: text("placement").notNull().default("directory"),
    craft: text("craft").notNull().default(""),
    city: text("city").notNull().default(""),
    views: integer("views").notNull().default(0),
    clicks: integer("clicks").notNull().default(0),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("ads_placement_idx").on(table.placement)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    link: text("link").notNull().default(""),
    /** request | quote | status | verification | system */
    type: text("type").notNull().default("system"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notif_user_idx").on(table.userId)],
);

/* ------------------------------------------------------------------ */
/* Card designs, settings, favorites                                    */
/* ------------------------------------------------------------------ */

export const cardDesigns = pgTable("card_designs", {
  id: serial("id").primaryKey(),
  craftsmanId: integer("craftsman_id")
    .notNull()
    .unique()
    .references(() => craftsmen.id, { onDelete: "cascade" }),
  template: text("template").notNull().default("atelier"),
  bgStart: text("bg_start").notNull().default("#17140f"),
  bgEnd: text("bg_end").notNull().default("#2b2418"),
  accent: text("accent").notNull().default("#c8553d"),
  textColor: text("text_color").notNull().default("#f7f2e8"),
  font: text("font").notNull().default("reem"),
  icon: text("icon").notNull().default("hammer"),
  pattern: text("pattern").notNull().default("dots"),
  showPhone: boolean("show_phone").notNull().default(true),
  showLocation: boolean("show_location").notNull().default(true),
  showRating: boolean("show_rating").notNull().default(true),
  tagline: text("tagline").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
});

export const favorites = pgTable(
  "favorites",
  {
    id: serial("id").primaryKey(),
    craftsmanId: integer("craftsman_id")
      .notNull()
      .references(() => craftsmen.id, { onDelete: "cascade" }),
    visitorKey: text("visitor_key").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("fav_unique_idx").on(table.craftsmanId, table.visitorKey)],
);

export type User = typeof users.$inferSelect;
export type Plan = typeof plans.$inferSelect;
export type Craftsman = typeof craftsmen.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type StaffMember = typeof staff.$inferSelect;
export type CardDesign = typeof cardDesigns.$inferSelect;
export type Specialty = typeof specialties.$inferSelect;
export type LocationRow = typeof locations.$inferSelect;
export type ServiceRequestRow = typeof serviceRequests.$inferSelect;
export type QuoteRow = typeof quotes.$inferSelect;
export type VerificationRequestRow = typeof verificationRequests.$inferSelect;
export type ReportRow = typeof reports.$inferSelect;
export type AdRow = typeof ads.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
