-- ===========================================================
-- حِرفتي — مخطط قاعدة البيانات (Supabase / PostgreSQL)
-- الصقه كما هو في: Supabase › SQL Editor › New query ثم Run.
-- آمن للتكرار: يصلح لقاعدة جديدة ولترقية قاعدة قائمة بدون حذف أي بيانات.
-- ملف مولَّد — لا تعدّله يدويًا: node scripts/generate-supabase-sql.mjs
-- ===========================================================

BEGIN;

-- 1) الجداول (27)
CREATE TABLE IF NOT EXISTS "ads" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"advertiser_name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"badge" text DEFAULT 'إعلان مموّل' NOT NULL,
	"image_url" text DEFAULT '' NOT NULL,
	"link_url" text DEFAULT '#' NOT NULL,
	"cta_label" text DEFAULT 'تصفح العرض' NOT NULL,
	"placement" text DEFAULT 'directory' NOT NULL,
	"craft" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor_id" integer,
	"actor_role" text DEFAULT '' NOT NULL,
	"action" text NOT NULL,
	"target_type" text DEFAULT '' NOT NULL,
	"target_id" text DEFAULT '' NOT NULL,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "card_designs" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"template" text DEFAULT 'atelier' NOT NULL,
	"bg_start" text DEFAULT '#17140f' NOT NULL,
	"bg_end" text DEFAULT '#2b2418' NOT NULL,
	"accent" text DEFAULT '#c8553d' NOT NULL,
	"text_color" text DEFAULT '#f7f2e8' NOT NULL,
	"font" text DEFAULT 'reem' NOT NULL,
	"icon" text DEFAULT 'hammer' NOT NULL,
	"pattern" text DEFAULT 'dots' NOT NULL,
	"show_phone" boolean DEFAULT true NOT NULL,
	"show_location" boolean DEFAULT true NOT NULL,
	"show_rating" boolean DEFAULT true NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "card_designs_craftsman_id_unique" UNIQUE("craftsman_id")
);

CREATE TABLE IF NOT EXISTS "craftsmen" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"craft" text NOT NULL,
	"city" text NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"lat" double precision DEFAULT 30.0444 NOT NULL,
	"lng" double precision DEFAULT 31.2357 NOT NULL,
	"location_consent" boolean DEFAULT false NOT NULL,
	"show_on_map" boolean DEFAULT true NOT NULL,
	"service_radius_km" integer DEFAULT 25 NOT NULL,
	"service_cities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"service_areas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"holidays" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"whatsapp" text DEFAULT '' NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"years_experience" integer DEFAULT 1 NOT NULL,
	"price_from" integer DEFAULT 0 NOT NULL,
	"account_type" text DEFAULT 'individual' NOT NULL,
	"availability" jsonb DEFAULT '{"days":["السبت","الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس"],"from":"09:00","to":"21:00","availableNow":true,"emergency24h":false,"note":""}'::jsonb NOT NULL,
	"plan_id" integer,
	"status" text DEFAULT 'active' NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"rating_tenths" integer DEFAULT 0 NOT NULL,
	"reviews_count" integer DEFAULT 0 NOT NULL,
	"jobs_done" integer DEFAULT 0 NOT NULL,
	"response_minutes" integer DEFAULT 60 NOT NULL,
	"avatar_url" text DEFAULT '' NOT NULL,
	"cover_url" text DEFAULT '' NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"featured_order" integer DEFAULT 0 NOT NULL,
	"referred_by_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "craftsmen_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "favorites" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"visitor_key" text NOT NULL,
	"user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "gallery" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"media_type" text DEFAULT 'image' NOT NULL,
	"url" text NOT NULL,
	"before_url" text DEFAULT '' NOT NULL,
	"thumbnail_url" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"customer_user_id" integer,
	"tracking_code" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"preferred_date" text DEFAULT '' NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attachments_expire_at" timestamp with time zone,
	"service_id" integer,
	"source" text DEFAULT 'profile' NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"handled_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"governorate" text NOT NULL,
	"areas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"lat" double precision DEFAULT 30.0444 NOT NULL,
	"lng" double precision DEFAULT 31.2357 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "locations_governorate_unique" UNIQUE("governorate")
);

CREATE TABLE IF NOT EXISTS "login_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"success" boolean DEFAULT false NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"link" text DEFAULT '' NOT NULL,
	"type" text DEFAULT 'system' NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "password_resets" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_resets_token_hash_unique" UNIQUE("token_hash")
);

CREATE TABLE IF NOT EXISTS "payment_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"account_name" text DEFAULT '' NOT NULL,
	"wallet_number" text NOT NULL,
	"instructions" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"craftsman_id" integer,
	"plan_id" integer NOT NULL,
	"amount" integer NOT NULL,
	"currency" text DEFAULT 'EGP' NOT NULL,
	"method_id" integer,
	"provider" text DEFAULT '' NOT NULL,
	"wallet_snapshot" text DEFAULT '' NOT NULL,
	"reference" text DEFAULT '' NOT NULL,
	"transfer_date" timestamp with time zone,
	"receipt_image" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"rejection_reason" text DEFAULT '' NOT NULL,
	"admin_note" text DEFAULT '' NOT NULL,
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"idempotency_key" text NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_idempotency_key_unique" UNIQUE("idempotency_key")
);

CREATE TABLE IF NOT EXISTS "plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"category" text DEFAULT 'craftsman' NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"period" text DEFAULT 'month' NOT NULL,
	"features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"badge" text DEFAULT '' NOT NULL,
	"accent" text DEFAULT '#c8553d' NOT NULL,
	"max_photos" integer DEFAULT 3 NOT NULL,
	"max_videos" integer DEFAULT 2 NOT NULL,
	"max_services" integer DEFAULT 3 NOT NULL,
	"team_seats" integer DEFAULT 0 NOT NULL,
	"search_boost" integer DEFAULT 0 NOT NULL,
	"analytics" boolean DEFAULT false NOT NULL,
	"custom_card" boolean DEFAULT true NOT NULL,
	"priority_support" boolean DEFAULT false NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "plans_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "quotes" (
	"id" serial PRIMARY KEY NOT NULL,
	"request_id" integer NOT NULL,
	"craftsman_id" integer NOT NULL,
	"price" integer NOT NULL,
	"duration" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"includes_materials" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"target_type" text DEFAULT 'craftsman' NOT NULL,
	"target_id" integer NOT NULL,
	"craftsman_id" integer,
	"reporter_user_id" integer,
	"reporter_name" text NOT NULL,
	"reporter_phone" text DEFAULT '' NOT NULL,
	"reason" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"admin_note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"request_id" integer,
	"author_user_id" integer,
	"verified_job" boolean DEFAULT false NOT NULL,
	"author_name" text NOT NULL,
	"rating" integer DEFAULT 5 NOT NULL,
	"comment" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"reply" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "security_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"severity" text DEFAULT 'info' NOT NULL,
	"user_id" integer,
	"ip" text DEFAULT '' NOT NULL,
	"path" text DEFAULT '' NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "service_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"tracking_code" text NOT NULL,
	"customer_user_id" integer,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"title" text NOT NULL,
	"craft" text NOT NULL,
	"city" text NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"budget_min" integer DEFAULT 0 NOT NULL,
	"budget_max" integer DEFAULT 0 NOT NULL,
	"preferred_date" text DEFAULT '' NOT NULL,
	"booking_at" text DEFAULT '' NOT NULL,
	"is_urgent" boolean DEFAULT false NOT NULL,
	"is_group" boolean DEFAULT false NOT NULL,
	"group_count" integer DEFAULT 1 NOT NULL,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attachments_expire_at" timestamp with time zone,
	"status" text DEFAULT 'open' NOT NULL,
	"accepted_quote_id" integer,
	"assigned_craftsman_id" integer,
	"reviewed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_requests_tracking_code_unique" UNIQUE("tracking_code")
);

CREATE TABLE IF NOT EXISTS "services" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"unit" text DEFAULT 'للقطعة' NOT NULL,
	"duration" text DEFAULT '' NOT NULL,
	"discount_percent" integer DEFAULT 0 NOT NULL,
	"warranty_months" integer DEFAULT 0 NOT NULL,
	"image_url" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "site_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS "specialties" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"icon" text DEFAULT 'tools' NOT NULL,
	"photo" text DEFAULT '/images/crafts/craft-1.jpg' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "specialties_name_unique" UNIQUE("name"),
	CONSTRAINT "specialties_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "staff" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" integer NOT NULL,
	"user_id" integer,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"last_active_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"plan_id" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone,
	"auto_renew" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'craftsman' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"avatar_url" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE TABLE IF NOT EXISTS "verification_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"full_name" text NOT NULL,
	"id_number_last4" text DEFAULT '' NOT NULL,
	"document_image" text DEFAULT '' NOT NULL,
	"work_image" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone
);

-- 2) أعمدة ناقصة في الجداول القديمة
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "advertiser_name" text;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "badge" text DEFAULT 'إعلان مموّل' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "image_url" text DEFAULT '' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "link_url" text DEFAULT '#' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "cta_label" text DEFAULT 'تصفح العرض' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "placement" text DEFAULT 'directory' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "craft" text DEFAULT '' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "views" integer DEFAULT 0 NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "clicks" integer DEFAULT 0 NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "ads" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actor_id" integer;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actor_role" text DEFAULT '' NOT NULL;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "action" text;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "target_type" text DEFAULT '' NOT NULL;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "target_id" text DEFAULT '' NOT NULL;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "template" text DEFAULT 'atelier' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "bg_start" text DEFAULT '#17140f' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "bg_end" text DEFAULT '#2b2418' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "accent" text DEFAULT '#c8553d' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "text_color" text DEFAULT '#f7f2e8' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "font" text DEFAULT 'reem' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "icon" text DEFAULT 'hammer' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "pattern" text DEFAULT 'dots' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "show_phone" boolean DEFAULT true NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "show_location" boolean DEFAULT true NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "show_rating" boolean DEFAULT true NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "tagline" text DEFAULT '' NOT NULL;
ALTER TABLE "card_designs" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "craft" text;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "city" text;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "lat" double precision DEFAULT 30.0444 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "lng" double precision DEFAULT 31.2357 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "location_consent" boolean DEFAULT false NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "show_on_map" boolean DEFAULT true NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "service_radius_km" integer DEFAULT 25 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "service_cities" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "service_areas" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "holidays" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "whatsapp" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "bio" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "years_experience" integer DEFAULT 1 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "price_from" integer DEFAULT 0 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "account_type" text DEFAULT 'individual' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "availability" jsonb DEFAULT '{"days":["السبت","الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس"],"from":"09:00","to":"21:00","availableNow":true,"emergency24h":false,"note":""}'::jsonb NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "verified" boolean DEFAULT false NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "rating_tenths" integer DEFAULT 0 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "reviews_count" integer DEFAULT 0 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "jobs_done" integer DEFAULT 0 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "response_minutes" integer DEFAULT 60 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "avatar_url" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "cover_url" text DEFAULT '' NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "views" integer DEFAULT 0 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "featured_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "referred_by_id" integer;
ALTER TABLE "craftsmen" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "favorites" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "favorites" ADD COLUMN IF NOT EXISTS "visitor_key" text;
ALTER TABLE "favorites" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "favorites" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "media_type" text DEFAULT 'image' NOT NULL;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "url" text;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "before_url" text DEFAULT '' NOT NULL;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "thumbnail_url" text DEFAULT '' NOT NULL;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "caption" text DEFAULT '' NOT NULL;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "gallery" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "customer_user_id" integer;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "tracking_code" text DEFAULT '' NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "phone" text;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "preferred_date" text DEFAULT '' NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "message" text DEFAULT '' NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "attachments" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "attachments_expire_at" timestamp with time zone;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "service_id" integer;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "source" text DEFAULT 'profile' NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'new' NOT NULL;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "handled_by" integer;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "governorate" text;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "areas" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "lat" double precision DEFAULT 30.0444 NOT NULL;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "lng" double precision DEFAULT 31.2357 NOT NULL;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "login_attempts" ADD COLUMN IF NOT EXISTS "email" text DEFAULT '' NOT NULL;
ALTER TABLE "login_attempts" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE "login_attempts" ADD COLUMN IF NOT EXISTS "success" boolean DEFAULT false NOT NULL;
ALTER TABLE "login_attempts" ADD COLUMN IF NOT EXISTS "user_agent" text DEFAULT '' NOT NULL;
ALTER TABLE "login_attempts" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "body" text DEFAULT '' NOT NULL;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "link" text DEFAULT '' NOT NULL;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "type" text DEFAULT 'system' NOT NULL;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "is_read" boolean DEFAULT false NOT NULL;
ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "password_resets" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "password_resets" ADD COLUMN IF NOT EXISTS "token_hash" text;
ALTER TABLE "password_resets" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE "password_resets" ADD COLUMN IF NOT EXISTS "used_at" timestamp with time zone;
ALTER TABLE "password_resets" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "provider" text;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "account_name" text DEFAULT '' NOT NULL;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "wallet_number" text;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "instructions" text DEFAULT '' NOT NULL;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "payment_methods" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "amount" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'EGP' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "method_id" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "provider" text DEFAULT '' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "wallet_snapshot" text DEFAULT '' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "reference" text DEFAULT '' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "transfer_date" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "receipt_image" text DEFAULT '' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "rejection_reason" text DEFAULT '' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "admin_note" text DEFAULT '' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "reviewed_by" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "idempotency_key" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "category" text DEFAULT 'craftsman' NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "tagline" text DEFAULT '' NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "price" integer DEFAULT 0 NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "period" text DEFAULT 'month' NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "features" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "badge" text DEFAULT '' NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "accent" text DEFAULT '#c8553d' NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "max_photos" integer DEFAULT 3 NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "max_videos" integer DEFAULT 2 NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "max_services" integer DEFAULT 3 NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "team_seats" integer DEFAULT 0 NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "search_boost" integer DEFAULT 0 NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "analytics" boolean DEFAULT false NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "custom_card" boolean DEFAULT true NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "priority_support" boolean DEFAULT false NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "request_id" integer;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "price" integer;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "duration" text DEFAULT '' NOT NULL;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "notes" text DEFAULT '' NOT NULL;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "includes_materials" boolean DEFAULT false NOT NULL;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "target_type" text DEFAULT 'craftsman' NOT NULL;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "target_id" integer;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "reporter_user_id" integer;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "reporter_name" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "reporter_phone" text DEFAULT '' NOT NULL;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "reason" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "details" text DEFAULT '' NOT NULL;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'open' NOT NULL;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "admin_note" text DEFAULT '' NOT NULL;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "request_id" integer;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "author_user_id" integer;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "verified_job" boolean DEFAULT false NOT NULL;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "author_name" text;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "rating" integer DEFAULT 5 NOT NULL;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "comment" text DEFAULT '' NOT NULL;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'published' NOT NULL;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "reply" text DEFAULT '' NOT NULL;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "type" text;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "severity" text DEFAULT 'info' NOT NULL;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "path" text DEFAULT '' NOT NULL;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "message" text DEFAULT '' NOT NULL;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "security_events" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "tracking_code" text;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "customer_user_id" integer;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "customer_name" text;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "customer_phone" text;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "craft" text;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "city" text;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "budget_min" integer DEFAULT 0 NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "budget_max" integer DEFAULT 0 NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "preferred_date" text DEFAULT '' NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "booking_at" text DEFAULT '' NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "is_urgent" boolean DEFAULT false NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "is_group" boolean DEFAULT false NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "group_count" integer DEFAULT 1 NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "attachments" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "attachments_expire_at" timestamp with time zone;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'open' NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "accepted_quote_id" integer;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "assigned_craftsman_id" integer;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "reviewed" boolean DEFAULT false NOT NULL;
ALTER TABLE "service_requests" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "price" integer DEFAULT 0 NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "unit" text DEFAULT 'للقطعة' NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "duration" text DEFAULT '' NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "discount_percent" integer DEFAULT 0 NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "warranty_months" integer DEFAULT 0 NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "image_url" text DEFAULT '' NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "user_agent" text DEFAULT '' NOT NULL;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "revoked_at" timestamp with time zone;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "value" jsonb;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "icon" text DEFAULT 'tools' NOT NULL;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "photo" text DEFAULT '/images/crafts/craft-1.jpg' NOT NULL;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE "specialties" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "owner_id" integer;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "role" text DEFAULT 'viewer' NOT NULL;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "permissions" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "last_active_at" timestamp with time zone;
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "started_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "ends_at" timestamp with time zone;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "auto_renew" boolean DEFAULT true NOT NULL;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_hash" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" text DEFAULT 'craftsman' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatar_url" text DEFAULT '' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "full_name" text;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "id_number_last4" text DEFAULT '' NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "document_image" text DEFAULT '' NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "work_image" text DEFAULT '' NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "notes" text DEFAULT '' NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "admin_note" text DEFAULT '' NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "verification_requests" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp with time zone;

-- 3) العلاقات
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'audit_logs_actor_id_users_id_fk') THEN
    ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'card_designs_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "card_designs" ADD CONSTRAINT "card_designs_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'craftsmen_user_id_users_id_fk') THEN
    ALTER TABLE "craftsmen" ADD CONSTRAINT "craftsmen_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'craftsmen_plan_id_plans_id_fk') THEN
    ALTER TABLE "craftsmen" ADD CONSTRAINT "craftsmen_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'favorites_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "favorites" ADD CONSTRAINT "favorites_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'favorites_user_id_users_id_fk') THEN
    ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gallery_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "gallery" ADD CONSTRAINT "gallery_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "leads" ADD CONSTRAINT "leads_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_customer_user_id_users_id_fk') THEN
    ALTER TABLE "leads" ADD CONSTRAINT "leads_customer_user_id_users_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_user_id_users_id_fk') THEN
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'password_resets_user_id_users_id_fk') THEN
    ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_user_id_users_id_fk') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_plan_id_plans_id_fk') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE restrict ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_method_id_payment_methods_id_fk') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_method_id_payment_methods_id_fk" FOREIGN KEY ("method_id") REFERENCES "public"."payment_methods"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_reviewed_by_users_id_fk') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quotes_request_id_service_requests_id_fk') THEN
    ALTER TABLE "quotes" ADD CONSTRAINT "quotes_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quotes_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "quotes" ADD CONSTRAINT "quotes_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reports_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "reports" ADD CONSTRAINT "reports_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reports_reporter_user_id_users_id_fk') THEN
    ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reviews_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "reviews" ADD CONSTRAINT "reviews_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reviews_author_user_id_users_id_fk') THEN
    ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'security_events_user_id_users_id_fk') THEN
    ALTER TABLE "security_events" ADD CONSTRAINT "security_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_requests_customer_user_id_users_id_fk') THEN
    ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_customer_user_id_users_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_requests_assigned_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_assigned_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("assigned_craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'services_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "services" ADD CONSTRAINT "services_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sessions_user_id_users_id_fk') THEN
    ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'staff_owner_id_users_id_fk') THEN
    ALTER TABLE "staff" ADD CONSTRAINT "staff_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'staff_user_id_users_id_fk') THEN
    ALTER TABLE "staff" ADD CONSTRAINT "staff_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_plan_id_plans_id_fk') THEN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'verification_requests_craftsman_id_craftsmen_id_fk') THEN
    ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES "public"."craftsmen"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;

-- 4) الفهارس
CREATE INDEX IF NOT EXISTS "ads_placement_idx" ON "ads" USING btree ("placement");
CREATE INDEX IF NOT EXISTS "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");
CREATE INDEX IF NOT EXISTS "craftsmen_city_idx" ON "craftsmen" USING btree ("city");
CREATE INDEX IF NOT EXISTS "craftsmen_craft_idx" ON "craftsmen" USING btree ("craft");
CREATE INDEX IF NOT EXISTS "craftsmen_status_idx" ON "craftsmen" USING btree ("status");
CREATE INDEX IF NOT EXISTS "craftsmen_user_idx" ON "craftsmen" USING btree ("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "fav_unique_idx" ON "favorites" USING btree ("craftsman_id","visitor_key");
CREATE INDEX IF NOT EXISTS "gallery_craftsman_idx" ON "gallery" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "leads_craftsman_idx" ON "leads" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "login_attempts_email_idx" ON "login_attempts" USING btree ("email","created_at");
CREATE INDEX IF NOT EXISTS "login_attempts_ip_idx" ON "login_attempts" USING btree ("ip","created_at");
CREATE INDEX IF NOT EXISTS "notif_user_idx" ON "notifications" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "password_resets_user_idx" ON "password_resets" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "payments_user_idx" ON "payments" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "payments_status_idx" ON "payments" USING btree ("status","created_at");
CREATE INDEX IF NOT EXISTS "payments_craftsman_idx" ON "payments" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "quotes_request_idx" ON "quotes" USING btree ("request_id");
CREATE INDEX IF NOT EXISTS "quotes_craftsman_idx" ON "quotes" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "reports_status_idx" ON "reports" USING btree ("status");
CREATE INDEX IF NOT EXISTS "reviews_craftsman_idx" ON "reviews" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "reviews_author_user_idx" ON "reviews" USING btree ("author_user_id");
CREATE INDEX IF NOT EXISTS "reviews_status_idx" ON "reviews" USING btree ("status","created_at");
CREATE INDEX IF NOT EXISTS "security_events_created_idx" ON "security_events" USING btree ("created_at");
CREATE INDEX IF NOT EXISTS "security_events_type_idx" ON "security_events" USING btree ("type","created_at");
CREATE INDEX IF NOT EXISTS "sreq_craft_idx" ON "service_requests" USING btree ("craft");
CREATE INDEX IF NOT EXISTS "sreq_city_idx" ON "service_requests" USING btree ("city");
CREATE INDEX IF NOT EXISTS "sreq_status_idx" ON "service_requests" USING btree ("status");
CREATE INDEX IF NOT EXISTS "sreq_customer_idx" ON "service_requests" USING btree ("customer_user_id");
CREATE INDEX IF NOT EXISTS "sreq_created_idx" ON "service_requests" USING btree ("created_at");
CREATE INDEX IF NOT EXISTS "services_craftsman_idx" ON "services" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "sessions_user_idx" ON "sessions" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "staff_owner_idx" ON "staff" USING btree ("owner_id");
CREATE INDEX IF NOT EXISTS "subs_craftsman_idx" ON "subscriptions" USING btree ("craftsman_id");
CREATE INDEX IF NOT EXISTS "verif_craftsman_idx" ON "verification_requests" USING btree ("craftsman_id");

-- مساحة تخزين الصور العامة (تُنفَّذ على Supabase فقط)
DO $$ BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    EXECUTE 'insert into storage.buckets (id, name, public) values (''hirfa-media'', ''hirfa-media'', true) on conflict (id) do nothing';
    EXECUTE 'drop policy if exists "hirfa media public read" on storage.objects';
    EXECUTE 'create policy "hirfa media public read" on storage.objects for select using (bucket_id = ''hirfa-media'')';
  END IF;
END $$;

COMMIT;
