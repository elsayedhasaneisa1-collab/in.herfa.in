-- ============================================================================
-- حِرفتي | الإعداد الكامل لقاعدة Supabase  (herfatyspace.vercel.app)
-- شغّل الملف كاملاً في Supabase › SQL Editor. آمن لإعادة التشغيل في أي وقت:
--  • ينشئ الجداول الناقصة • يضيف أي عمود ناقص في قاعدة قديمة (سبب "حدث خطأ مؤقت")
--  • العلاقات والفهارس • حذف بيانات العرض القديمة • قفل الجداول عن anon/authenticated
-- بعده شغّل supabase/create-owner.sql مرة واحدة لإنشاء المالك.
-- مولّد تلقائياً: node scripts/build-full-setup.mjs
-- ============================================================================
SET statement_timeout = 0;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Tables
CREATE TABLE IF NOT EXISTS public."academy_courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"craft" text DEFAULT '' NOT NULL,
	"level" text DEFAULT 'beginner' NOT NULL,
	"cover_url" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "academy_courses_slug_unique" UNIQUE("slug")
);
CREATE TABLE IF NOT EXISTS public."academy_lessons" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"duration_minutes" integer DEFAULT 5 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."academy_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"completed_lessons" integer DEFAULT 0 NOT NULL,
	"certificate_code" text DEFAULT '' NOT NULL,
	"completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."ads" (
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
CREATE TABLE IF NOT EXISTS public."ambassador_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"badge" text DEFAULT 'سفير حِرفتي' NOT NULL,
	"rewards_note" text DEFAULT '' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" integer,
	CONSTRAINT "ambassador_profiles_user_id_unique" UNIQUE("user_id")
);
CREATE TABLE IF NOT EXISTS public."app_secrets" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."audit_logs" (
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
CREATE TABLE IF NOT EXISTS public."card_designs" (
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
CREATE TABLE IF NOT EXISTS public."complaints" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"kind" text DEFAULT 'complaint' NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"contact" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."craftsman_achievements" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"icon" text DEFAULT 'medal' NOT NULL,
	"period" text DEFAULT 'all' NOT NULL,
	"awarded_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."craftsman_customers" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"name" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"total_due" integer DEFAULT 0 NOT NULL,
	"last_contact_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."craftsmen" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"craft" text NOT NULL,
	"city" text NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"place_details" text DEFAULT '' NOT NULL,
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
	"status" text DEFAULT 'pending' NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"rating_tenths" integer DEFAULT 0 NOT NULL,
	"reviews_count" integer DEFAULT 0 NOT NULL,
	"jobs_done" integer DEFAULT 0 NOT NULL,
	"response_minutes" integer DEFAULT 60 NOT NULL,
	"avatar_url" text DEFAULT '' NOT NULL,
	"cover_url" text DEFAULT '' NOT NULL,
	"cover_video_url" text DEFAULT '' NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"featured_order" integer DEFAULT 0 NOT NULL,
	"referred_by_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "craftsmen_slug_unique" UNIQUE("slug")
);
CREATE TABLE IF NOT EXISTS public."customer_interactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"customer_id" integer NOT NULL,
	"kind" text DEFAULT 'note' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	"happened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."discount_codes" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"percent" integer NOT NULL,
	"max_uses" integer DEFAULT 1 NOT NULL,
	"uses" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "discount_codes_code_unique" UNIQUE("code")
);
CREATE TABLE IF NOT EXISTS public."favorites" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"visitor_key" text NOT NULL,
	"user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."gallery" (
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
CREATE TABLE IF NOT EXISTS public."inventory_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"name" text NOT NULL,
	"unit" text DEFAULT 'قطعة' NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	"low_at" integer DEFAULT 3 NOT NULL,
	"unit_cost" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."job_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"craft" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."leads" (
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
CREATE TABLE IF NOT EXISTS public."ledger_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"kind" text DEFAULT 'income' NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"happened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"governorate" text NOT NULL,
	"areas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"lat" double precision DEFAULT 30.0444 NOT NULL,
	"lng" double precision DEFAULT 31.2357 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "locations_governorate_unique" UNIQUE("governorate")
);
CREATE TABLE IF NOT EXISTS public."login_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"success" boolean DEFAULT false NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."media_uploads" (
	"id" serial PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"thumbnail_url" text DEFAULT '' NOT NULL,
	"storage_key" text DEFAULT '' NOT NULL,
	"storage" text DEFAULT 'r2' NOT NULL,
	"mime" text DEFAULT 'image/webp' NOT NULL,
	"bytes" integer DEFAULT 0 NOT NULL,
	"width" integer DEFAULT 0 NOT NULL,
	"height" integer DEFAULT 0 NOT NULL,
	"uploader_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"link" text DEFAULT '' NOT NULL,
	"type" text DEFAULT 'system' NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."password_resets" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_resets_token_hash_unique" UNIQUE("token_hash")
);
CREATE TABLE IF NOT EXISTS public."payment_methods" (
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
CREATE TABLE IF NOT EXISTS public."payments" (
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
	"discount_code" text DEFAULT '' NOT NULL,
	"discount_amount" integer DEFAULT 0 NOT NULL,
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
CREATE TABLE IF NOT EXISTS public."plans" (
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
	"max_job_posts" integer DEFAULT 1 NOT NULL,
	"search_boost" integer DEFAULT 0 NOT NULL,
	"analytics" boolean DEFAULT false NOT NULL,
	"cover_video" boolean DEFAULT false NOT NULL,
	"custom_card" boolean DEFAULT true NOT NULL,
	"crm" boolean DEFAULT false NOT NULL,
	"inventory" boolean DEFAULT false NOT NULL,
	"academy" boolean DEFAULT true NOT NULL,
	"ambassador" boolean DEFAULT false NOT NULL,
	"monthly_uploads" integer DEFAULT 40 NOT NULL,
	"priority_support" boolean DEFAULT false NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "plans_slug_unique" UNIQUE("slug")
);
CREATE TABLE IF NOT EXISTS public."product_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."product_favorites" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."product_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer,
	"buyer_id" integer NOT NULL,
	"seller_id" integer NOT NULL,
	"product_title" text DEFAULT '' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"unit_price" integer DEFAULT 0 NOT NULL,
	"commission_percent" integer DEFAULT 0 NOT NULL,
	"commission_amount" integer DEFAULT 0 NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."product_reactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"value" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."products" (
	"id" serial PRIMARY KEY NOT NULL,
	"seller_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"likes" integer DEFAULT 0 NOT NULL,
	"dislikes" integer DEFAULT 0 NOT NULL,
	"comments_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."profile_views" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"visitor_key" text NOT NULL,
	"day" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."push_subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"session_id" text,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."quotes" (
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
CREATE TABLE IF NOT EXISTS public."referrals" (
	"id" serial PRIMARY KEY NOT NULL,
	"referrer_user_id" integer NOT NULL,
	"invited_user_id" integer,
	"code" text NOT NULL,
	"status" text DEFAULT 'joined' NOT NULL,
	"reward_note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referrals_invited_user_id_unique" UNIQUE("invited_user_id")
);
CREATE TABLE IF NOT EXISTS public."reports" (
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
CREATE TABLE IF NOT EXISTS public."reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"request_id" integer,
	"verified_job" boolean DEFAULT false NOT NULL,
	"author_user_id" integer,
	"author_name" text NOT NULL,
	"rating" integer DEFAULT 5 NOT NULL,
	"comment" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"reply" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."security_events" (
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
CREATE TABLE IF NOT EXISTS public."service_reminders" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"customer_id" integer,
	"title" text NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."service_requests" (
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
CREATE TABLE IF NOT EXISTS public."services" (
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
CREATE TABLE IF NOT EXISTS public."sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."site_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS public."specialties" (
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
CREATE TABLE IF NOT EXISTS public."staff" (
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
CREATE TABLE IF NOT EXISTS public."subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"craftsman_id" integer NOT NULL,
	"plan_id" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone,
	"auto_renew" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."team_invites" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"role" text DEFAULT 'moderator' NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by_id" integer NOT NULL,
	"label" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"used_by_id" integer,
	"used_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_invites_code_unique" UNIQUE("code")
);
CREATE TABLE IF NOT EXISTS public."usage_counters" (
	"id" serial PRIMARY KEY NOT NULL,
	"scope" text NOT NULL,
	"key" text NOT NULL,
	"day" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS public."users" (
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
CREATE TABLE IF NOT EXISTS public."verification_requests" (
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

-- 2) Upgrade older databases: add every missing column
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "summary" text DEFAULT '' NOT NULL;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "craft" text DEFAULT '' NOT NULL;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "level" text DEFAULT 'beginner' NOT NULL;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "cover_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "created_by" integer;
ALTER TABLE public."academy_courses" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."academy_lessons" ADD COLUMN IF NOT EXISTS "course_id" integer;
ALTER TABLE public."academy_lessons" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."academy_lessons" ADD COLUMN IF NOT EXISTS "body" text DEFAULT '' NOT NULL;
ALTER TABLE public."academy_lessons" ADD COLUMN IF NOT EXISTS "duration_minutes" integer DEFAULT 5 NOT NULL;
ALTER TABLE public."academy_lessons" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."academy_lessons" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."academy_progress" ADD COLUMN IF NOT EXISTS "course_id" integer;
ALTER TABLE public."academy_progress" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."academy_progress" ADD COLUMN IF NOT EXISTS "completed_lessons" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."academy_progress" ADD COLUMN IF NOT EXISTS "certificate_code" text DEFAULT '' NOT NULL;
ALTER TABLE public."academy_progress" ADD COLUMN IF NOT EXISTS "completed_at" timestamp with time zone;
ALTER TABLE public."academy_progress" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "advertiser_name" text;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "badge" text DEFAULT 'إعلان مموّل' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "image_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "link_url" text DEFAULT '#' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "cta_label" text DEFAULT 'تصفح العرض' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "placement" text DEFAULT 'directory' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "craft" text DEFAULT '' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "views" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "clicks" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."ads" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."ambassador_profiles" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."ambassador_profiles" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE public."ambassador_profiles" ADD COLUMN IF NOT EXISTS "badge" text DEFAULT 'سفير حِرفتي' NOT NULL;
ALTER TABLE public."ambassador_profiles" ADD COLUMN IF NOT EXISTS "rewards_note" text DEFAULT '' NOT NULL;
ALTER TABLE public."ambassador_profiles" ADD COLUMN IF NOT EXISTS "joined_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."ambassador_profiles" ADD COLUMN IF NOT EXISTS "created_by" integer;
ALTER TABLE public."app_secrets" ADD COLUMN IF NOT EXISTS "value" text;
ALTER TABLE public."app_secrets" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "actor_id" integer;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "actor_role" text DEFAULT '' NOT NULL;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "action" text;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "target_type" text DEFAULT '' NOT NULL;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "target_id" text DEFAULT '' NOT NULL;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE public."audit_logs" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "template" text DEFAULT 'atelier' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "bg_start" text DEFAULT '#17140f' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "bg_end" text DEFAULT '#2b2418' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "accent" text DEFAULT '#c8553d' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "text_color" text DEFAULT '#f7f2e8' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "font" text DEFAULT 'reem' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "icon" text DEFAULT 'hammer' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "pattern" text DEFAULT 'dots' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "show_phone" boolean DEFAULT true NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "show_location" boolean DEFAULT true NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "show_rating" boolean DEFAULT true NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "tagline" text DEFAULT '' NOT NULL;
ALTER TABLE public."card_designs" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "kind" text DEFAULT 'complaint' NOT NULL;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "subject" text;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "body" text;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "contact" text DEFAULT '' NOT NULL;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'new' NOT NULL;
ALTER TABLE public."complaints" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."craftsman_achievements" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."craftsman_achievements" ADD COLUMN IF NOT EXISTS "key" text;
ALTER TABLE public."craftsman_achievements" ADD COLUMN IF NOT EXISTS "label" text;
ALTER TABLE public."craftsman_achievements" ADD COLUMN IF NOT EXISTS "icon" text DEFAULT 'medal' NOT NULL;
ALTER TABLE public."craftsman_achievements" ADD COLUMN IF NOT EXISTS "period" text DEFAULT 'all' NOT NULL;
ALTER TABLE public."craftsman_achievements" ADD COLUMN IF NOT EXISTS "awarded_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "notes" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "total_due" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "last_contact_at" timestamp with time zone;
ALTER TABLE public."craftsman_customers" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "craft" text;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "city" text;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "place_details" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "lat" double precision DEFAULT 30.0444 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "lng" double precision DEFAULT 31.2357 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "location_consent" boolean DEFAULT false NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "show_on_map" boolean DEFAULT true NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "service_radius_km" integer DEFAULT 25 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "service_cities" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "service_areas" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "holidays" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "whatsapp" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "bio" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "years_experience" integer DEFAULT 1 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "price_from" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "account_type" text DEFAULT 'individual' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "availability" jsonb DEFAULT '{"days":["السبت","الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس"],"from":"09:00","to":"21:00","availableNow":true,"emergency24h":false,"note":""}'::jsonb NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "verified" boolean DEFAULT false NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "rating_tenths" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "reviews_count" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "jobs_done" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "response_minutes" integer DEFAULT 60 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "avatar_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "cover_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "cover_video_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "views" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "featured_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "referred_by_id" integer;
ALTER TABLE public."craftsmen" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "customer_id" integer;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "kind" text DEFAULT 'note' NOT NULL;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "summary" text DEFAULT '' NOT NULL;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "amount" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "happened_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."customer_interactions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "code" text;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "percent" integer;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "max_uses" integer DEFAULT 1 NOT NULL;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "uses" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "created_by" integer;
ALTER TABLE public."discount_codes" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."favorites" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."favorites" ADD COLUMN IF NOT EXISTS "visitor_key" text;
ALTER TABLE public."favorites" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."favorites" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "media_type" text DEFAULT 'image' NOT NULL;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "url" text;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "before_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "thumbnail_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "caption" text DEFAULT '' NOT NULL;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."gallery" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "unit" text DEFAULT 'قطعة' NOT NULL;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "quantity" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "low_at" integer DEFAULT 3 NOT NULL;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "unit_cost" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."inventory_items" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "kind" text;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "craft" text DEFAULT '' NOT NULL;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "details" text DEFAULT '' NOT NULL;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'open' NOT NULL;
ALTER TABLE public."job_posts" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "customer_user_id" integer;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "tracking_code" text DEFAULT '' NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "phone" text;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "preferred_date" text DEFAULT '' NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "message" text DEFAULT '' NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "attachments" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "attachments_expire_at" timestamp with time zone;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "service_id" integer;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "source" text DEFAULT 'profile' NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'new' NOT NULL;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "handled_by" integer;
ALTER TABLE public."leads" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "kind" text DEFAULT 'income' NOT NULL;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "category" text DEFAULT '' NOT NULL;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "amount" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "note" text DEFAULT '' NOT NULL;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "happened_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."ledger_entries" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."locations" ADD COLUMN IF NOT EXISTS "governorate" text;
ALTER TABLE public."locations" ADD COLUMN IF NOT EXISTS "areas" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."locations" ADD COLUMN IF NOT EXISTS "lat" double precision DEFAULT 30.0444 NOT NULL;
ALTER TABLE public."locations" ADD COLUMN IF NOT EXISTS "lng" double precision DEFAULT 31.2357 NOT NULL;
ALTER TABLE public."locations" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE public."locations" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."login_attempts" ADD COLUMN IF NOT EXISTS "email" text DEFAULT '' NOT NULL;
ALTER TABLE public."login_attempts" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE public."login_attempts" ADD COLUMN IF NOT EXISTS "success" boolean DEFAULT false NOT NULL;
ALTER TABLE public."login_attempts" ADD COLUMN IF NOT EXISTS "user_agent" text DEFAULT '' NOT NULL;
ALTER TABLE public."login_attempts" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "url" text;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "thumbnail_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "storage_key" text DEFAULT '' NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "storage" text DEFAULT 'r2' NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "mime" text DEFAULT 'image/webp' NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "bytes" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "width" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "height" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "uploader_user_id" integer;
ALTER TABLE public."media_uploads" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "body" text DEFAULT '' NOT NULL;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "link" text DEFAULT '' NOT NULL;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "type" text DEFAULT 'system' NOT NULL;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "is_read" boolean DEFAULT false NOT NULL;
ALTER TABLE public."notifications" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."password_resets" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."password_resets" ADD COLUMN IF NOT EXISTS "token_hash" text;
ALTER TABLE public."password_resets" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE public."password_resets" ADD COLUMN IF NOT EXISTS "used_at" timestamp with time zone;
ALTER TABLE public."password_resets" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "provider" text;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "account_name" text DEFAULT '' NOT NULL;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "wallet_number" text;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "instructions" text DEFAULT '' NOT NULL;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."payment_methods" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "amount" integer;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'EGP' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "method_id" integer;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "provider" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "wallet_snapshot" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "reference" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "transfer_date" timestamp with time zone;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "receipt_image" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "discount_code" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "discount_amount" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "rejection_reason" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "admin_note" text DEFAULT '' NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "reviewed_by" integer;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp with time zone;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "idempotency_key" text;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."payments" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "category" text DEFAULT 'craftsman' NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "tagline" text DEFAULT '' NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "price" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "period" text DEFAULT 'month' NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "features" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "badge" text DEFAULT '' NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "accent" text DEFAULT '#c8553d' NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "max_photos" integer DEFAULT 3 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "max_videos" integer DEFAULT 2 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "max_services" integer DEFAULT 3 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "team_seats" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "max_job_posts" integer DEFAULT 1 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "search_boost" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "analytics" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "cover_video" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "custom_card" boolean DEFAULT true NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "crm" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "inventory" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "academy" boolean DEFAULT true NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "ambassador" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "monthly_uploads" integer DEFAULT 40 NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "priority_support" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE public."plans" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."product_comments" ADD COLUMN IF NOT EXISTS "product_id" integer;
ALTER TABLE public."product_comments" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."product_comments" ADD COLUMN IF NOT EXISTS "body" text;
ALTER TABLE public."product_comments" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."product_favorites" ADD COLUMN IF NOT EXISTS "product_id" integer;
ALTER TABLE public."product_favorites" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."product_favorites" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "product_id" integer;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "buyer_id" integer;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "seller_id" integer;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "product_title" text DEFAULT '' NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "quantity" integer DEFAULT 1 NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "unit_price" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "commission_percent" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "commission_amount" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "note" text DEFAULT '' NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'new' NOT NULL;
ALTER TABLE public."product_orders" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."product_reactions" ADD COLUMN IF NOT EXISTS "product_id" integer;
ALTER TABLE public."product_reactions" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."product_reactions" ADD COLUMN IF NOT EXISTS "value" integer;
ALTER TABLE public."product_reactions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "seller_id" integer;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "price" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "category" text DEFAULT '' NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "images" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "likes" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "dislikes" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "comments_count" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."products" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."profile_views" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."profile_views" ADD COLUMN IF NOT EXISTS "visitor_key" text;
ALTER TABLE public."profile_views" ADD COLUMN IF NOT EXISTS "day" text;
ALTER TABLE public."profile_views" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "session_id" text;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "endpoint" text;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "p256dh" text;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "auth" text;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "user_agent" text DEFAULT '' NOT NULL;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."push_subscriptions" ADD COLUMN IF NOT EXISTS "last_used_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "request_id" integer;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "price" integer;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "duration" text DEFAULT '' NOT NULL;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "notes" text DEFAULT '' NOT NULL;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "includes_materials" boolean DEFAULT false NOT NULL;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE public."quotes" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."referrals" ADD COLUMN IF NOT EXISTS "referrer_user_id" integer;
ALTER TABLE public."referrals" ADD COLUMN IF NOT EXISTS "invited_user_id" integer;
ALTER TABLE public."referrals" ADD COLUMN IF NOT EXISTS "code" text;
ALTER TABLE public."referrals" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'joined' NOT NULL;
ALTER TABLE public."referrals" ADD COLUMN IF NOT EXISTS "reward_note" text DEFAULT '' NOT NULL;
ALTER TABLE public."referrals" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "target_type" text DEFAULT 'craftsman' NOT NULL;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "target_id" integer;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "reporter_user_id" integer;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "reporter_name" text;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "reporter_phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "reason" text;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "details" text DEFAULT '' NOT NULL;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'open' NOT NULL;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "admin_note" text DEFAULT '' NOT NULL;
ALTER TABLE public."reports" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "request_id" integer;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "verified_job" boolean DEFAULT false NOT NULL;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "author_user_id" integer;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "author_name" text;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "rating" integer DEFAULT 5 NOT NULL;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "comment" text DEFAULT '' NOT NULL;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'published' NOT NULL;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "reply" text DEFAULT '' NOT NULL;
ALTER TABLE public."reviews" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "type" text;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "severity" text DEFAULT 'info' NOT NULL;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "path" text DEFAULT '' NOT NULL;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "message" text DEFAULT '' NOT NULL;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public."security_events" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "customer_id" integer;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "due_at" timestamp with time zone;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "notes" text DEFAULT '' NOT NULL;
ALTER TABLE public."service_reminders" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "tracking_code" text;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "customer_user_id" integer;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "customer_name" text;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "customer_phone" text;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "craft" text;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "city" text;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "budget_min" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "budget_max" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "preferred_date" text DEFAULT '' NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "booking_at" text DEFAULT '' NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "is_urgent" boolean DEFAULT false NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "is_group" boolean DEFAULT false NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "group_count" integer DEFAULT 1 NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "attachments" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "attachments_expire_at" timestamp with time zone;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'open' NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "accepted_quote_id" integer;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "assigned_craftsman_id" integer;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "reviewed" boolean DEFAULT false NOT NULL;
ALTER TABLE public."service_requests" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "title" text;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "price" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "unit" text DEFAULT 'للقطعة' NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "duration" text DEFAULT '' NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "discount_percent" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "warranty_months" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "image_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."services" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "ip" text DEFAULT '' NOT NULL;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "user_agent" text DEFAULT '' NOT NULL;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "revoked_at" timestamp with time zone;
ALTER TABLE public."sessions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."site_settings" ADD COLUMN IF NOT EXISTS "value" jsonb;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "icon" text DEFAULT 'tools' NOT NULL;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "photo" text DEFAULT '/images/crafts/craft-1.jpg' NOT NULL;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
ALTER TABLE public."specialties" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "owner_id" integer;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "role" text DEFAULT 'viewer' NOT NULL;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "permissions" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "last_active_at" timestamp with time zone;
ALTER TABLE public."staff" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "started_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "ends_at" timestamp with time zone;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "auto_renew" boolean DEFAULT true NOT NULL;
ALTER TABLE public."subscriptions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "code" text;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "role" text DEFAULT 'moderator' NOT NULL;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "permissions" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "created_by_id" integer;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "label" text DEFAULT '' NOT NULL;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "used_by_id" integer;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "used_at" timestamp with time zone;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE public."team_invites" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."usage_counters" ADD COLUMN IF NOT EXISTS "scope" text;
ALTER TABLE public."usage_counters" ADD COLUMN IF NOT EXISTS "key" text;
ALTER TABLE public."usage_counters" ADD COLUMN IF NOT EXISTS "day" text;
ALTER TABLE public."usage_counters" ADD COLUMN IF NOT EXISTS "count" integer DEFAULT 0 NOT NULL;
ALTER TABLE public."usage_counters" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "phone" text DEFAULT '' NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "password_hash" text;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "role" text DEFAULT 'craftsman' NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "city" text DEFAULT '' NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "area" text DEFAULT '' NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "avatar_url" text DEFAULT '' NOT NULL;
ALTER TABLE public."users" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "craftsman_id" integer;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "full_name" text;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "id_number_last4" text DEFAULT '' NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "document_image" text DEFAULT '' NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "work_image" text DEFAULT '' NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "notes" text DEFAULT '' NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "admin_note" text DEFAULT '' NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public."verification_requests" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp with time zone;

-- 3) Unique / composite constraints (skipped with a notice if old data conflicts)
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."academy_courses" ADD CONSTRAINT "academy_courses_slug_unique" UNIQUE("slug")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_courses_slug_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."ambassador_profiles" ADD CONSTRAINT "ambassador_profiles_user_id_unique" UNIQUE("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ambassador_profiles_user_id_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."card_designs" ADD CONSTRAINT "card_designs_craftsman_id_unique" UNIQUE("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped card_designs_craftsman_id_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."craftsmen" ADD CONSTRAINT "craftsmen_slug_unique" UNIQUE("slug")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_slug_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."discount_codes" ADD CONSTRAINT "discount_codes_code_unique" UNIQUE("code")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped discount_codes_code_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."locations" ADD CONSTRAINT "locations_governorate_unique" UNIQUE("governorate")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped locations_governorate_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."password_resets" ADD CONSTRAINT "password_resets_token_hash_unique" UNIQUE("token_hash")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped password_resets_token_hash_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."payments" ADD CONSTRAINT "payments_idempotency_key_unique" UNIQUE("idempotency_key")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_idempotency_key_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."plans" ADD CONSTRAINT "plans_slug_unique" UNIQUE("slug")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped plans_slug_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."referrals" ADD CONSTRAINT "referrals_invited_user_id_unique" UNIQUE("invited_user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped referrals_invited_user_id_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_tracking_code_unique" UNIQUE("tracking_code")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped service_requests_tracking_code_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."specialties" ADD CONSTRAINT "specialties_name_unique" UNIQUE("name")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped specialties_name_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."specialties" ADD CONSTRAINT "specialties_slug_unique" UNIQUE("slug")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped specialties_slug_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."team_invites" ADD CONSTRAINT "team_invites_code_unique" UNIQUE("code")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped team_invites_code_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."users" ADD CONSTRAINT "users_email_unique" UNIQUE("email")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped users_email_unique: %', SQLERRM;
END $s$;

-- 4) Foreign keys and indexes
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."academy_courses" ADD CONSTRAINT "academy_courses_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_courses_created_by_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."academy_lessons" ADD CONSTRAINT "academy_lessons_course_id_academy_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES public."academy_courses"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_lessons_course_id_academy_courses_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."academy_progress" ADD CONSTRAINT "academy_progress_course_id_academy_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES public."academy_courses"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_progress_course_id_academy_courses_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."academy_progress" ADD CONSTRAINT "academy_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_progress_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."ambassador_profiles" ADD CONSTRAINT "ambassador_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ambassador_profiles_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."ambassador_profiles" ADD CONSTRAINT "ambassador_profiles_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ambassador_profiles_created_by_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped audit_logs_actor_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."card_designs" ADD CONSTRAINT "card_designs_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped card_designs_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."complaints" ADD CONSTRAINT "complaints_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped complaints_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."craftsman_achievements" ADD CONSTRAINT "craftsman_achievements_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsman_achievements_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."craftsman_customers" ADD CONSTRAINT "craftsman_customers_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsman_customers_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."craftsmen" ADD CONSTRAINT "craftsmen_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."craftsmen" ADD CONSTRAINT "craftsmen_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES public."plans"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_plan_id_plans_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."customer_interactions" ADD CONSTRAINT "customer_interactions_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped customer_interactions_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."customer_interactions" ADD CONSTRAINT "customer_interactions_customer_id_craftsman_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES public."craftsman_customers"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped customer_interactions_customer_id_craftsman_customers_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."discount_codes" ADD CONSTRAINT "discount_codes_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped discount_codes_created_by_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."favorites" ADD CONSTRAINT "favorites_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped favorites_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."favorites" ADD CONSTRAINT "favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped favorites_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."gallery" ADD CONSTRAINT "gallery_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped gallery_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."inventory_items" ADD CONSTRAINT "inventory_items_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped inventory_items_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."job_posts" ADD CONSTRAINT "job_posts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped job_posts_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."leads" ADD CONSTRAINT "leads_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped leads_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."leads" ADD CONSTRAINT "leads_customer_user_id_users_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped leads_customer_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."ledger_entries" ADD CONSTRAINT "ledger_entries_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ledger_entries_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."media_uploads" ADD CONSTRAINT "media_uploads_uploader_user_id_users_id_fk" FOREIGN KEY ("uploader_user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped media_uploads_uploader_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped notifications_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped password_resets_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."payments" ADD CONSTRAINT "payments_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."payments" ADD CONSTRAINT "payments_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES public."plans"("id") ON DELETE restrict ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_plan_id_plans_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."payments" ADD CONSTRAINT "payments_method_id_payment_methods_id_fk" FOREIGN KEY ("method_id") REFERENCES public."payment_methods"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_method_id_payment_methods_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."payments" ADD CONSTRAINT "payments_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_reviewed_by_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_comments" ADD CONSTRAINT "product_comments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES public."products"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_comments_product_id_products_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_comments" ADD CONSTRAINT "product_comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_comments_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_favorites" ADD CONSTRAINT "product_favorites_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES public."products"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_favorites_product_id_products_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_favorites" ADD CONSTRAINT "product_favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_favorites_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_orders" ADD CONSTRAINT "product_orders_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES public."products"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_orders_product_id_products_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_orders" ADD CONSTRAINT "product_orders_buyer_id_users_id_fk" FOREIGN KEY ("buyer_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_orders_buyer_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_orders" ADD CONSTRAINT "product_orders_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_orders_seller_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_reactions" ADD CONSTRAINT "product_reactions_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES public."products"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_reactions_product_id_products_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."product_reactions" ADD CONSTRAINT "product_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_reactions_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."products" ADD CONSTRAINT "products_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped products_seller_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."profile_views" ADD CONSTRAINT "profile_views_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped profile_views_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped push_subscriptions_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."push_subscriptions" ADD CONSTRAINT "push_subscriptions_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES public."sessions"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped push_subscriptions_session_id_sessions_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES public."service_requests"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped quotes_request_id_service_requests_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped quotes_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."referrals" ADD CONSTRAINT "referrals_referrer_user_id_users_id_fk" FOREIGN KEY ("referrer_user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped referrals_referrer_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."referrals" ADD CONSTRAINT "referrals_invited_user_id_users_id_fk" FOREIGN KEY ("invited_user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped referrals_invited_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."reports" ADD CONSTRAINT "reports_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reports_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."reports" ADD CONSTRAINT "reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reports_reporter_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reviews_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reviews_author_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."security_events" ADD CONSTRAINT "security_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped security_events_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."service_reminders" ADD CONSTRAINT "service_reminders_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped service_reminders_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."service_reminders" ADD CONSTRAINT "service_reminders_customer_id_craftsman_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES public."craftsman_customers"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped service_reminders_customer_id_craftsman_customers_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_customer_user_id_users_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped service_requests_customer_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_assigned_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("assigned_craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped service_requests_assigned_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."services" ADD CONSTRAINT "services_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped services_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sessions_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."staff" ADD CONSTRAINT "staff_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped staff_owner_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."staff" ADD CONSTRAINT "staff_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped staff_user_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."subscriptions" ADD CONSTRAINT "subscriptions_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped subscriptions_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES public."plans"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped subscriptions_plan_id_plans_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."team_invites" ADD CONSTRAINT "team_invites_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES public."users"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped team_invites_created_by_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."team_invites" ADD CONSTRAINT "team_invites_used_by_id_users_id_fk" FOREIGN KEY ("used_by_id") REFERENCES public."users"("id") ON DELETE set null ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped team_invites_used_by_id_users_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$ALTER TABLE public."verification_requests" ADD CONSTRAINT "verification_requests_craftsman_id_craftsmen_id_fk" FOREIGN KEY ("craftsman_id") REFERENCES public."craftsmen"("id") ON DELETE cascade ON UPDATE no action$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped verification_requests_craftsman_id_craftsmen_id_fk: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "academy_course_active_idx" ON public."academy_courses" USING btree ("active","sort_order")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_course_active_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "academy_lesson_course_idx" ON public."academy_lessons" USING btree ("course_id","sort_order")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_lesson_course_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "academy_progress_unique" ON public."academy_progress" USING btree ("course_id","user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped academy_progress_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "ads_placement_idx" ON public."ads" USING btree ("placement")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ads_placement_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "ambassador_status_idx" ON public."ambassador_profiles" USING btree ("status")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ambassador_status_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "audit_logs_created_idx" ON public."audit_logs" USING btree ("created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped audit_logs_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "complaints_status_created_idx" ON public."complaints" USING btree ("status","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped complaints_status_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "achievement_unique" ON public."craftsman_achievements" USING btree ("craftsman_id","key","period")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped achievement_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "customer_book_idx" ON public."craftsman_customers" USING btree ("craftsman_id","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped customer_book_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "craftsmen_city_idx" ON public."craftsmen" USING btree ("city")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_city_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "craftsmen_craft_idx" ON public."craftsmen" USING btree ("craft")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_craft_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "craftsmen_status_idx" ON public."craftsmen" USING btree ("status")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_status_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "craftsmen_user_idx" ON public."craftsmen" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped craftsmen_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "interaction_customer_idx" ON public."customer_interactions" USING btree ("customer_id","happened_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped interaction_customer_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "fav_unique_idx" ON public."favorites" USING btree ("craftsman_id","visitor_key")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped fav_unique_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "gallery_craftsman_idx" ON public."gallery" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped gallery_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "inventory_craftsman_idx" ON public."inventory_items" USING btree ("craftsman_id","name")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped inventory_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "job_posts_kind_created_idx" ON public."job_posts" USING btree ("kind","status","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped job_posts_kind_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "job_posts_user_idx" ON public."job_posts" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped job_posts_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "leads_craftsman_idx" ON public."leads" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped leads_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "ledger_idx" ON public."ledger_entries" USING btree ("craftsman_id","happened_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped ledger_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "login_attempts_email_idx" ON public."login_attempts" USING btree ("email","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped login_attempts_email_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "login_attempts_ip_idx" ON public."login_attempts" USING btree ("ip","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped login_attempts_ip_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "media_uploads_uploader_idx" ON public."media_uploads" USING btree ("uploader_user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped media_uploads_uploader_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "media_uploads_created_idx" ON public."media_uploads" USING btree ("created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped media_uploads_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "notif_user_idx" ON public."notifications" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped notif_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "notif_created_idx" ON public."notifications" USING btree ("created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped notif_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "password_resets_user_idx" ON public."password_resets" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped password_resets_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "payments_user_idx" ON public."payments" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "payments_status_idx" ON public."payments" USING btree ("status","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_status_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "payments_craftsman_idx" ON public."payments" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped payments_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "product_comments_product_idx" ON public."product_comments" USING btree ("product_id","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_comments_product_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "product_favorite_unique_idx" ON public."product_favorites" USING btree ("product_id","user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_favorite_unique_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "product_orders_seller_idx" ON public."product_orders" USING btree ("seller_id","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_orders_seller_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "product_orders_buyer_idx" ON public."product_orders" USING btree ("buyer_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_orders_buyer_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "product_reaction_unique_idx" ON public."product_reactions" USING btree ("product_id","user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped product_reaction_unique_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "products_seller_idx" ON public."products" USING btree ("seller_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped products_seller_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "products_status_created_idx" ON public."products" USING btree ("status","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped products_status_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "profile_view_unique" ON public."profile_views" USING btree ("craftsman_id","visitor_key","day")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped profile_view_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "profile_view_day_idx" ON public."profile_views" USING btree ("craftsman_id","day")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped profile_view_day_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "push_endpoint_idx" ON public."push_subscriptions" USING btree ("endpoint")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped push_endpoint_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "push_user_idx" ON public."push_subscriptions" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped push_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "quotes_request_idx" ON public."quotes" USING btree ("request_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped quotes_request_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "quotes_craftsman_idx" ON public."quotes" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped quotes_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "referral_referrer_idx" ON public."referrals" USING btree ("referrer_user_id","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped referral_referrer_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "reports_status_idx" ON public."reports" USING btree ("status")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reports_status_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "reviews_author_user_idx" ON public."reviews" USING btree ("author_user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reviews_author_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "reviews_craftsman_idx" ON public."reviews" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reviews_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "reviews_status_idx" ON public."reviews" USING btree ("status","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reviews_status_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "security_events_created_idx" ON public."security_events" USING btree ("created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped security_events_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "security_events_type_idx" ON public."security_events" USING btree ("type","created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped security_events_type_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "reminder_due_idx" ON public."service_reminders" USING btree ("craftsman_id","status","due_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped reminder_due_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "sreq_craft_idx" ON public."service_requests" USING btree ("craft")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sreq_craft_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "sreq_city_idx" ON public."service_requests" USING btree ("city")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sreq_city_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "sreq_status_idx" ON public."service_requests" USING btree ("status")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sreq_status_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "sreq_customer_idx" ON public."service_requests" USING btree ("customer_user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sreq_customer_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "sreq_created_idx" ON public."service_requests" USING btree ("created_at")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sreq_created_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "services_craftsman_idx" ON public."services" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped services_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "sessions_user_idx" ON public."sessions" USING btree ("user_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped sessions_user_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "staff_owner_idx" ON public."staff" USING btree ("owner_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped staff_owner_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "subs_craftsman_idx" ON public."subscriptions" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped subs_craftsman_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "team_invites_code_idx" ON public."team_invites" USING btree ("code")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped team_invites_code_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "team_invites_creator_idx" ON public."team_invites" USING btree ("created_by_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped team_invites_creator_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE UNIQUE INDEX IF NOT EXISTS "usage_counter_unique" ON public."usage_counters" USING btree ("scope","key","day")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped usage_counter_unique: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "usage_counter_day_idx" ON public."usage_counters" USING btree ("day")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped usage_counter_day_idx: %', SQLERRM;
END $s$;
DO $s$ BEGIN
  EXECUTE $q$CREATE INDEX IF NOT EXISTS "verif_craftsman_idx" ON public."verification_requests" USING btree ("craftsman_id")$q$;
EXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
  WHEN others THEN RAISE NOTICE 'skipped verif_craftsman_idx: %', SQLERRM;
END $s$;

-- 5) Remove legacy demo / fixture rows (exact signatures only)
-- حِرفتي | حذف الحرفيين التجريبيين المعروفين من النسخة القديمة فقط.
-- خذ نسخة احتياطية من قاعدة الإنتاج أولاً. شغّل schema.sql قبل هذا الملف.
-- بيان واحد ذري، قابل للتكرار. لا يعتمد على أرقام الصفوف أو قطاع البريد أو كلمة مرور قديمة.
-- المطابقة تشمل: الرابط + الاسم + الهاتف + التخصص + المدينة + الحساب المرتبط (أو ملف يتيم).
-- عند وجود نشاط حقيقي مرتبط بالملف، يتم إخفاؤه بدلاً من حذف السجلات التجارية.
DO $cleanup$
DECLARE
  ids integer[]; accounts integer[]; retained integer[]; removed integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(20260210);
  WITH known(slug,name,phone,craft,city) AS (VALUES
      ('karim-abdelfattah', 'كريم عبد الفتاح', '01066778899', 'حدادة ولحام', 'طنطا'),
      ('noha-sadek', 'نهى صادق', '01011229988', 'تنظيف وصيانة', 'الجيزة'),
      ('islam-reggab', 'إسلام رجب', '01088990011', 'سباكة', 'الإسكندرية'),
      ('sayed-shalaby', 'سيد الشاذلي', '01122334455', 'دهان وديكور', 'المنصورة'),
      ('mahmoud-samean', 'محمود سمعان', '01033445566', 'تكييف وصيانة', 'القاهرة'),
      ('omar-ragab', 'عم رجب', '01099887766', 'نجارة', 'القاهرة'),
      ('wael-nabil', 'وائل نبيل', '01077889900', 'أجهزة منزلية', 'القاهرة'),
      ('ahmed-fathy', 'أحمد فتحي', '01099001122', 'كهرباء', 'الجيزة'),
      ('fatma-el-sayed', 'فاطمة السيد', '01055667788', 'خياطة وتفصيل', 'القاهرة'),
      ('amir-fathy', 'أمير فتحي', '01011223344', 'نجارة', 'القاهرة')
  ) SELECT coalesce(array_agg(c.id), '{}'::integer[]),
      (SELECT coalesce(array_agg(u2.id),'{}'::integer[]) FROM public.users u2 JOIN known k2 ON lower(u2.email)=k2.slug||'@hirfa.eg' AND u2.name=k2.name AND u2.phone=k2.phone WHERE u2.role='craftsman')
    INTO ids, accounts FROM public.craftsmen c
    JOIN known k ON (c.slug,c.name,c.phone,c.craft,c.city)=(k.slug,k.name,k.phone,k.craft,k.city)
    LEFT JOIN public.users u ON u.id=c.user_id
    WHERE c.user_id IS NULL OR (u.role='craftsman' AND lower(u.email)=k.slug||'@hirfa.eg');

  -- Preserve payment history and any post-launch customer interactions.
  SELECT coalesce(array_agg(c.id),'{}'::integer[]) INTO retained FROM public.craftsmen c
    WHERE c.id=ANY(ids) AND (
      EXISTS(SELECT 1 FROM public.payments p WHERE p.craftsman_id=c.id OR p.user_id=c.user_id)
      OR EXISTS(SELECT 1 FROM public.reviews r WHERE r.craftsman_id=c.id AND r.author_user_id IS NOT NULL)
      OR EXISTS(SELECT 1 FROM public.leads l WHERE l.craftsman_id=c.id)
      OR EXISTS(SELECT 1 FROM public.service_requests r WHERE r.assigned_craftsman_id=c.id AND r.tracking_code NOT IN ('HRF-1042','HRF-1088','HRF-2001'))
      OR EXISTS(SELECT 1 FROM public.quotes q JOIN public.service_requests r ON r.id=q.request_id WHERE q.craftsman_id=c.id AND r.tracking_code NOT IN ('HRF-1042','HRF-1088','HRF-2001'))
    );
  UPDATE public.craftsmen SET status='suspended',featured=false,verified=false WHERE id=ANY(retained) AND status<>'suspended';
  -- Restrict all other cleanup to the exact legacy fixture signatures.
  DELETE FROM public.service_requests WHERE (tracking_code,title) IN (
    ('HRF-2001','ترميم دولاب خشب وتغيير المفصلات'),('HRF-1042','تجديد مطبخ خشب وتركيب مفصلات سوفت كلوز'),('HRF-1088','صيانة وشحن تكييف سبليت 2.25 حصان')) AND customer_phone='01022334455';
  DELETE FROM public.reports WHERE craftsman_id=ANY(ids) AND reason='رقم تليفون لا يخص صاحب الحرفة' AND details='حاولت الاتصال مرتين والخط مغلق طول اليوم، يرجى المراجعة.';
  DELETE FROM public.craftsmen WHERE id=ANY(ids) AND NOT(id=ANY(retained));
  GET DIAGNOSTICS removed = ROW_COUNT;
  DELETE FROM public.users u WHERE u.id=ANY(accounts) AND u.role='craftsman'
    AND NOT EXISTS(SELECT 1 FROM public.craftsmen c WHERE c.user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.service_requests r WHERE r.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.leads l WHERE l.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.reviews r WHERE r.author_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.staff s WHERE s.user_id=u.id OR s.owner_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.payments p WHERE p.user_id=u.id);
  DELETE FROM public.users u WHERE u.role='customer' AND lower(u.email)='sara@hirfa.eg' AND u.name='سارة محمود' AND u.phone='01022334455'
    AND NOT EXISTS(SELECT 1 FROM public.service_requests r WHERE r.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.leads l WHERE l.customer_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.reviews r WHERE r.author_user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM public.payments p WHERE p.user_id=u.id);
  DELETE FROM public.staff WHERE user_id IS NULL AND (email,name) IN (('maha@hirfa.eg','مها عبد الله'),('karim@hirfa.eg','كريم سامي'),('noura@hirfa.eg','نورا حسن'));
  DELETE FROM public.ads WHERE (title,advertiser_name) IN (
    ('خصم 20% على عدد النجارة والكهرباء الأصلية','شركة النيل للعدد والمعدات'),
    ('دهانات أصلية وألوان كمبيوتر بأقل سعر متر','توكيل ألوان مصر للدهانات'),
    ('توريد خامات السباكة والكهرباء المعتمدة بالضمان','مؤسسة الأمل للتوريدات الهندسية'),
    ('خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل','معرض الدلتا للأخشاب'),
    ('مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل','شركة البناء الحديث للتوريدات'));
  -- Genuine accounts sometimes inherited a stock avatar. Clear the photo, never the account.
  UPDATE public.craftsmen SET avatar_url='' WHERE avatar_url ~ '^/images/avatars/craftsman-([1-9]|10)\.jpg$';
  UPDATE public.users SET avatar_url='' WHERE avatar_url ~ '^/images/avatars/craftsman-([1-9]|10)\.jpg$';
  RAISE NOTICE 'Hirfati: removed % legacy demo profiles; % archived to retain customer history.',removed,cardinality(retained);
END;
$cleanup$;

-- 6) Lock every table: server-side sessions only, no anon/authenticated access
DO $protect$
DECLARE t text; client_role text; seq text;
BEGIN
  FOREACH t IN ARRAY ARRAY['academy_courses', 'academy_lessons', 'academy_progress', 'ads', 'ambassador_profiles', 'app_secrets', 'audit_logs', 'card_designs', 'complaints', 'craftsman_achievements', 'craftsman_customers', 'craftsmen', 'customer_interactions', 'discount_codes', 'favorites', 'gallery', 'inventory_items', 'job_posts', 'leads', 'ledger_entries', 'locations', 'login_attempts', 'media_uploads', 'notifications', 'password_resets', 'payment_methods', 'payments', 'plans', 'product_comments', 'product_favorites', 'product_orders', 'product_reactions', 'products', 'profile_views', 'push_subscriptions', 'quotes', 'referrals', 'reports', 'reviews', 'security_events', 'service_reminders', 'service_requests', 'services', 'sessions', 'site_settings', 'specialties', 'staff', 'subscriptions', 'team_invites', 'usage_counters', 'users', 'verification_requests'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', t);
    seq := NULL;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=t AND column_name='id') THEN
      seq := pg_get_serial_sequence(format('public.%I', t), 'id');
    END IF;
    IF seq IS NOT NULL THEN EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM PUBLIC', seq); END IF;
    FOREACH client_role IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=client_role) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', t, client_role);
        IF seq IS NOT NULL THEN EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM %I', seq, client_role); END IF;
      END IF;
    END LOOP;
  END LOOP;
END $protect$;

-- 7) Verify: should return 52
SELECT count(*) AS hirfati_tables FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('academy_courses', 'academy_lessons', 'academy_progress', 'ads', 'ambassador_profiles', 'app_secrets', 'audit_logs', 'card_designs', 'complaints', 'craftsman_achievements', 'craftsman_customers', 'craftsmen', 'customer_interactions', 'discount_codes', 'favorites', 'gallery', 'inventory_items', 'job_posts', 'leads', 'ledger_entries', 'locations', 'login_attempts', 'media_uploads', 'notifications', 'password_resets', 'payment_methods', 'payments', 'plans', 'product_comments', 'product_favorites', 'product_orders', 'product_reactions', 'products', 'profile_views', 'push_subscriptions', 'quotes', 'referrals', 'reports', 'reviews', 'security_events', 'service_reminders', 'service_requests', 'services', 'sessions', 'site_settings', 'specialties', 'staff', 'subscriptions', 'team_invites', 'usage_counters', 'users', 'verification_requests');

