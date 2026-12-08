import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgSchema,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Everything lives in its own Postgres schema so it can share a database with other
 * apps (public.*, gmail_tracker.*) without touching their tables.
 */
export const portfolioSchema = pgSchema("portfolio");
const pgTable = portfolioSchema.table.bind(portfolioSchema) as typeof portfolioSchema.table;
const pgEnum = portfolioSchema.enum.bind(portfolioSchema) as typeof portfolioSchema.enum;

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

export const publicationStatus = pgEnum("publication_status", ["draft", "published"]);

const ts = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

const status = () => publicationStatus("status").notNull().default("draft");
const sortOrder = () => integer("sort_order").notNull().default(0);

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 254 }).notNull(),
    passwordHash: text("password_hash").notNull(), // argon2id
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...ts(),
  },
  (t) => [uniqueIndex("admin_users_email_uq").on(t.email)],
);

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    // SHA-256 of the cookie token. The raw token is never stored.
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 400 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("admin_sessions_token_uq").on(t.tokenHash),
    index("admin_sessions_user_idx").on(t.userId),
    index("admin_sessions_expires_idx").on(t.expiresAt),
  ],
);

/** Fixed-window counters for login + contact rate limiting (works on serverless). */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: varchar("key", { length: 200 }).primaryKey(), // e.g. "login:<ip>"
    count: integer("count").notNull().default(0),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rate_limits_window_idx").on(t.windowStart)],
);

/* ------------------------------------------------------------------ */
/* Media metadata (binaries live in Supabase Storage, never here)      */
/* ------------------------------------------------------------------ */

export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    url: text("url").notNull(),
    storagePath: text("storage_path").notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    originalName: varchar("original_name", { length: 255 }),
    uploadedBy: uuid("uploaded_by").references(() => adminUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("media_storage_path_uq").on(t.storagePath)],
);

/* ------------------------------------------------------------------ */
/* Profile + About (single row)                                        */
/* ------------------------------------------------------------------ */

export const profile = pgTable(
  "profile",
  {
    id: smallint("id").primaryKey().default(1),
    fullName: varchar("full_name", { length: 120 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull().default(""),
    heroHeadline: varchar("hero_headline", { length: 200 }).notNull(),
    heroSubtitle: varchar("hero_subtitle", { length: 400 }).notNull().default(""),
    profileImageUrl: text("profile_image_url"),
    resumeUrl: text("resume_url"),
    email: varchar("email", { length: 254 }).notNull(),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    // About
    aboutIntro: text("about_intro").notNull().default(""),
    aboutBio: text("about_bio").notNull().default(""),
    interests: text("interests").array().notNull().default(sql`'{}'::text[]`),
    ...ts(),
  },
  (t) => [check("profile_singleton", sql`${t.id} = 1`)],
);

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

export const employmentType = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "freelance",
]);

export const experiences = pgTable(
  "experiences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    company: varchar("company", { length: 160 }).notNull(),
    jobTitle: varchar("job_title", { length: 160 }).notNull(),
    employmentType: employmentType("employment_type").notNull().default("full_time"),
    location: varchar("location", { length: 160 }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    isCurrent: boolean("is_current").notNull().default(false),
    logoUrl: text("logo_url"),
    shortDescription: text("short_description").notNull().default(""),
    sortOrder: sortOrder(),
    status: status(),
    ...ts(),
  },
  (t) => [
    index("experiences_status_sort_idx").on(t.status, t.sortOrder),
    check("experiences_dates_ck", sql`${t.endDate} IS NULL OR ${t.endDate} >= ${t.startDate}`),
    check("experiences_current_ck", sql`NOT (${t.isCurrent} AND ${t.endDate} IS NOT NULL)`),
  ],
);

export const experienceResponsibilities = pgTable(
  "experience_responsibilities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    experienceId: uuid("experience_id")
      .notNull()
      .references(() => experiences.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    sortOrder: sortOrder(),
  },
  (t) => [index("exp_resp_exp_sort_idx").on(t.experienceId, t.sortOrder)],
);

export const experienceAchievements = pgTable(
  "experience_achievements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    experienceId: uuid("experience_id")
      .notNull()
      .references(() => experiences.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    sortOrder: sortOrder(),
  },
  (t) => [index("exp_ach_exp_sort_idx").on(t.experienceId, t.sortOrder)],
);

export const experienceTechnologies = pgTable(
  "experience_technologies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    experienceId: uuid("experience_id")
      .notNull()
      .references(() => experiences.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    sortOrder: sortOrder(),
  },
  (t) => [uniqueIndex("exp_tech_uq").on(t.experienceId, t.name)],
);

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: varchar("slug", { length: 120 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    shortDescription: text("short_description").notNull().default(""),
    detailedDescription: text("detailed_description").notNull().default(""),
    problemStatement: text("problem_statement").notNull().default(""),
    solution: text("solution").notNull().default(""),
    technicalImplementation: text("technical_implementation").notNull().default(""),
    thumbnailUrl: text("thumbnail_url"),
    githubUrl: text("github_url"),
    liveUrl: text("live_url"),
    category: varchar("category", { length: 80 }),
    isFeatured: boolean("is_featured").notNull().default(false),
    startDate: date("start_date", { mode: "string" }),
    completionDate: date("completion_date", { mode: "string" }),
    sortOrder: sortOrder(),
    status: status(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...ts(),
  },
  (t) => [
    uniqueIndex("projects_slug_uq").on(t.slug),
    index("projects_status_sort_idx").on(t.status, t.sortOrder),
    index("projects_featured_idx").on(t.isFeatured, t.status),
    check("projects_slug_ck", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
  ],
);

export const projectImages = pgTable(
  "project_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    altText: varchar("alt_text", { length: 200 }).notNull().default(""),
    sortOrder: sortOrder(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("project_images_project_sort_idx").on(t.projectId, t.sortOrder)],
);

export const projectTechnologies = pgTable(
  "project_technologies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    sortOrder: sortOrder(),
  },
  (t) => [uniqueIndex("project_tech_uq").on(t.projectId, t.name)],
);

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const skillCategories = pgTable(
  "skill_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    sortOrder: sortOrder(),
    enabled: boolean("enabled").notNull().default(true),
    ...ts(),
  },
  (t) => [
    uniqueIndex("skill_categories_name_uq").on(t.name),
    index("skill_categories_sort_idx").on(t.enabled, t.sortOrder),
  ],
);

export const skills = pgTable(
  "skills",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => skillCategories.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    iconUrl: text("icon_url"), // uploaded icon
    iconKey: varchar("icon_key", { length: 60 }), // or a built-in icon name
    sortOrder: sortOrder(),
    enabled: boolean("enabled").notNull().default(true),
    ...ts(),
  },
  (t) => [
    uniqueIndex("skills_category_name_uq").on(t.categoryId, t.name),
    index("skills_category_sort_idx").on(t.categoryId, t.enabled, t.sortOrder),
  ],
);

/* ------------------------------------------------------------------ */
/* Achievements, certifications, education                             */
/* ------------------------------------------------------------------ */

export const achievements = pgTable(
  "achievements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 200 }).notNull(),
    organization: varchar("organization", { length: 200 }),
    awardedOn: date("awarded_on", { mode: "string" }),
    description: text("description").notNull().default(""),
    fileUrl: text("file_url"), // certificate image or PDF
    credentialUrl: text("credential_url"),
    sortOrder: sortOrder(),
    status: status(),
    ...ts(),
  },
  (t) => [index("achievements_status_sort_idx").on(t.status, t.sortOrder)],
);

export const certifications = pgTable(
  "certifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 200 }).notNull(),
    organization: varchar("organization", { length: 200 }),
    issuedOn: date("issued_on", { mode: "string" }),
    description: text("description").notNull().default(""),
    fileUrl: text("file_url"),
    credentialUrl: text("credential_url"),
    sortOrder: sortOrder(),
    status: status(),
    ...ts(),
  },
  (t) => [index("certifications_status_sort_idx").on(t.status, t.sortOrder)],
);

export const education = pgTable(
  "education",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    institution: varchar("institution", { length: 200 }).notNull(),
    degree: varchar("degree", { length: 160 }).notNull(),
    specialization: varchar("specialization", { length: 160 }),
    score: varchar("score", { length: 60 }), // CGPA / percentage
    startYear: smallint("start_year"),
    endYear: smallint("end_year"),
    description: text("description").notNull().default(""),
    sortOrder: sortOrder(),
    status: status(),
    ...ts(),
  },
  (t) => [
    index("education_status_sort_idx").on(t.status, t.sortOrder),
    check("education_years_ck", sql`${t.endYear} IS NULL OR ${t.startYear} IS NULL OR ${t.endYear} >= ${t.startYear}`),
  ],
);

/* ------------------------------------------------------------------ */
/* Contact messages                                                    */
/* ------------------------------------------------------------------ */

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    subject: varchar("subject", { length: 150 }).notNull(),
    message: text("message").notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 400 }),
    readAt: timestamp("read_at", { withTimezone: true }), // null = unread
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("contact_messages_created_idx").on(t.createdAt),
    index("contact_messages_unread_idx").on(t.readAt),
  ],
);
