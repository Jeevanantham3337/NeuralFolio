CREATE SCHEMA "portfolio";
--> statement-breakpoint
CREATE TYPE "portfolio"."employment_type" AS ENUM('full_time', 'part_time', 'contract', 'internship', 'freelance');--> statement-breakpoint
CREATE TYPE "portfolio"."publication_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "portfolio"."achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"organization" varchar(200),
	"awarded_on" date,
	"description" text DEFAULT '' NOT NULL,
	"file_url" text,
	"credential_url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "portfolio"."publication_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."admin_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip" varchar(64),
	"user_agent" varchar(400),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."admin_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(254) NOT NULL,
	"password_hash" text NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."certifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"organization" varchar(200),
	"issued_on" date,
	"description" text DEFAULT '' NOT NULL,
	"file_url" text,
	"credential_url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "portfolio"."publication_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."contact_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(254) NOT NULL,
	"subject" varchar(150) NOT NULL,
	"message" text NOT NULL,
	"ip" varchar(64),
	"user_agent" varchar(400),
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution" varchar(200) NOT NULL,
	"degree" varchar(160) NOT NULL,
	"specialization" varchar(160),
	"score" varchar(60),
	"start_year" smallint,
	"end_year" smallint,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "portfolio"."publication_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "education_years_ck" CHECK ("portfolio"."education"."end_year" IS NULL OR "portfolio"."education"."start_year" IS NULL OR "portfolio"."education"."end_year" >= "portfolio"."education"."start_year")
);
--> statement-breakpoint
CREATE TABLE "portfolio"."experience_achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"experience_id" uuid NOT NULL,
	"text" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."experience_responsibilities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"experience_id" uuid NOT NULL,
	"text" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."experience_technologies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"experience_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company" varchar(160) NOT NULL,
	"job_title" varchar(160) NOT NULL,
	"employment_type" "portfolio"."employment_type" DEFAULT 'full_time' NOT NULL,
	"location" varchar(160),
	"start_date" date NOT NULL,
	"end_date" date,
	"is_current" boolean DEFAULT false NOT NULL,
	"logo_url" text,
	"short_description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "portfolio"."publication_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiences_dates_ck" CHECK ("portfolio"."experiences"."end_date" IS NULL OR "portfolio"."experiences"."end_date" >= "portfolio"."experiences"."start_date"),
	CONSTRAINT "experiences_current_ck" CHECK (NOT ("portfolio"."experiences"."is_current" AND "portfolio"."experiences"."end_date" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "portfolio"."media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"original_name" varchar(255),
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."profile" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"full_name" varchar(120) NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"hero_headline" varchar(200) NOT NULL,
	"hero_subtitle" varchar(400) DEFAULT '' NOT NULL,
	"profile_image_url" text,
	"resume_url" text,
	"email" varchar(254) NOT NULL,
	"linkedin_url" text,
	"github_url" text,
	"about_intro" text DEFAULT '' NOT NULL,
	"about_bio" text DEFAULT '' NOT NULL,
	"interests" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_singleton" CHECK ("portfolio"."profile"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "portfolio"."project_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"url" text NOT NULL,
	"alt_text" varchar(200) DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."project_technologies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"title" varchar(160) NOT NULL,
	"short_description" text DEFAULT '' NOT NULL,
	"detailed_description" text DEFAULT '' NOT NULL,
	"problem_statement" text DEFAULT '' NOT NULL,
	"solution" text DEFAULT '' NOT NULL,
	"technical_implementation" text DEFAULT '' NOT NULL,
	"thumbnail_url" text,
	"github_url" text,
	"live_url" text,
	"category" varchar(80),
	"is_featured" boolean DEFAULT false NOT NULL,
	"start_date" date,
	"completion_date" date,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "portfolio"."publication_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_slug_ck" CHECK ("portfolio"."projects"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "portfolio"."rate_limits" (
	"key" varchar(200) PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."skill_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio"."skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"icon_url" text,
	"icon_key" varchar(60),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "portfolio"."admin_sessions" ADD CONSTRAINT "admin_sessions_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "portfolio"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."experience_achievements" ADD CONSTRAINT "experience_achievements_experience_id_experiences_id_fk" FOREIGN KEY ("experience_id") REFERENCES "portfolio"."experiences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."experience_responsibilities" ADD CONSTRAINT "experience_responsibilities_experience_id_experiences_id_fk" FOREIGN KEY ("experience_id") REFERENCES "portfolio"."experiences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."experience_technologies" ADD CONSTRAINT "experience_technologies_experience_id_experiences_id_fk" FOREIGN KEY ("experience_id") REFERENCES "portfolio"."experiences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."media" ADD CONSTRAINT "media_uploaded_by_admin_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "portfolio"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."project_images" ADD CONSTRAINT "project_images_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "portfolio"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."project_technologies" ADD CONSTRAINT "project_technologies_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "portfolio"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio"."skills" ADD CONSTRAINT "skills_category_id_skill_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "portfolio"."skill_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "achievements_status_sort_idx" ON "portfolio"."achievements" USING btree ("status","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_sessions_token_uq" ON "portfolio"."admin_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "admin_sessions_user_idx" ON "portfolio"."admin_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_sessions_expires_idx" ON "portfolio"."admin_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_users_email_uq" ON "portfolio"."admin_users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "certifications_status_sort_idx" ON "portfolio"."certifications" USING btree ("status","sort_order");--> statement-breakpoint
CREATE INDEX "contact_messages_created_idx" ON "portfolio"."contact_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "contact_messages_unread_idx" ON "portfolio"."contact_messages" USING btree ("read_at");--> statement-breakpoint
CREATE INDEX "education_status_sort_idx" ON "portfolio"."education" USING btree ("status","sort_order");--> statement-breakpoint
CREATE INDEX "exp_ach_exp_sort_idx" ON "portfolio"."experience_achievements" USING btree ("experience_id","sort_order");--> statement-breakpoint
CREATE INDEX "exp_resp_exp_sort_idx" ON "portfolio"."experience_responsibilities" USING btree ("experience_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "exp_tech_uq" ON "portfolio"."experience_technologies" USING btree ("experience_id","name");--> statement-breakpoint
CREATE INDEX "experiences_status_sort_idx" ON "portfolio"."experiences" USING btree ("status","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "media_storage_path_uq" ON "portfolio"."media" USING btree ("storage_path");--> statement-breakpoint
CREATE INDEX "project_images_project_sort_idx" ON "portfolio"."project_images" USING btree ("project_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "project_tech_uq" ON "portfolio"."project_technologies" USING btree ("project_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_slug_uq" ON "portfolio"."projects" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "projects_status_sort_idx" ON "portfolio"."projects" USING btree ("status","sort_order");--> statement-breakpoint
CREATE INDEX "projects_featured_idx" ON "portfolio"."projects" USING btree ("is_featured","status");--> statement-breakpoint
CREATE INDEX "rate_limits_window_idx" ON "portfolio"."rate_limits" USING btree ("window_start");--> statement-breakpoint
CREATE UNIQUE INDEX "skill_categories_name_uq" ON "portfolio"."skill_categories" USING btree ("name");--> statement-breakpoint
CREATE INDEX "skill_categories_sort_idx" ON "portfolio"."skill_categories" USING btree ("enabled","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "skills_category_name_uq" ON "portfolio"."skills" USING btree ("category_id","name");--> statement-breakpoint
CREATE INDEX "skills_category_sort_idx" ON "portfolio"."skills" USING btree ("category_id","enabled","sort_order");