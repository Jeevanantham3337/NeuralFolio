import "server-only";
import { cacheTag } from "next/cache";
import { and, asc, count, eq, inArray, max, min, sql } from "drizzle-orm";
import { db, schema } from "@/server/db";
import type { ProjectViewData } from "@/components/project/ProjectView";

/**
 * Public, cached read layer. Only published rows are returned; every fetcher is tagged
 * "content" so `revalidatePublic()` refreshes the site after any admin mutation.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-03-15" -> "Mar 2024" (string math only, no Date: safe during prerender). */
function monthYear(d: string | null): string | null {
  if (!d) return null;
  const [y, m] = d.split("-");
  const idx = Number(m) - 1;
  return MONTHS[idx] ? `${MONTHS[idx]} ${y}` : y;
}

const year = (d: string | null) => (d ? d.slice(0, 4) : null);

const EMPLOYMENT_LABEL: Record<string, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
  freelance: "Freelance",
};

export type PublicProfile = {
  fullName: string;
  title: string;
  headline: string;
  subtitle: string;
  intro: string;
  bio: string;
  interests: string[];
  email: string;
  linkedin: string | null;
  github: string | null;
  resumeUrl: string | null;
  imageUrl: string | null;
};

export async function getProfile(): Promise<PublicProfile | null> {
  "use cache";
  cacheTag("content");
  const [p] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1)).limit(1);
  if (!p) return null;
  return {
    fullName: p.fullName,
    title: p.title,
    headline: p.heroHeadline,
    subtitle: p.heroSubtitle,
    intro: p.aboutIntro,
    bio: p.aboutBio,
    interests: p.interests,
    email: p.email,
    linkedin: p.linkedinUrl,
    github: p.githubUrl,
    resumeUrl: p.resumeUrl,
    imageUrl: p.profileImageUrl,
  };
}

export async function getSkillCategories() {
  "use cache";
  cacheTag("content");
  const cats = await db
    .select()
    .from(schema.skillCategories)
    .where(eq(schema.skillCategories.enabled, true))
    .orderBy(asc(schema.skillCategories.sortOrder), asc(schema.skillCategories.name));
  if (!cats.length) return [];
  const rows = await db
    .select()
    .from(schema.skills)
    .where(
      and(
        eq(schema.skills.enabled, true),
        inArray(schema.skills.categoryId, cats.map((c) => c.id)),
      ),
    )
    .orderBy(asc(schema.skills.sortOrder), asc(schema.skills.name));
  return cats
    .map((c) => ({
      name: c.name,
      skills: rows.filter((s) => s.categoryId === c.id).map((s) => s.name),
    }))
    .filter((c) => c.skills.length > 0);
}

export async function getExperiences() {
  "use cache";
  cacheTag("content");
  const exps = await db
    .select()
    .from(schema.experiences)
    .where(eq(schema.experiences.status, "published"))
    .orderBy(asc(schema.experiences.sortOrder), asc(schema.experiences.startDate));
  if (!exps.length) return [];
  const ids = exps.map((e) => e.id);
  const [resp, ach, tech] = await Promise.all([
    db
      .select()
      .from(schema.experienceResponsibilities)
      .where(inArray(schema.experienceResponsibilities.experienceId, ids))
      .orderBy(asc(schema.experienceResponsibilities.sortOrder)),
    db
      .select()
      .from(schema.experienceAchievements)
      .where(inArray(schema.experienceAchievements.experienceId, ids))
      .orderBy(asc(schema.experienceAchievements.sortOrder)),
    db
      .select()
      .from(schema.experienceTechnologies)
      .where(inArray(schema.experienceTechnologies.experienceId, ids))
      .orderBy(asc(schema.experienceTechnologies.sortOrder)),
  ]);
  return exps.map((e) => ({
    id: e.id,
    company: e.company,
    role: e.jobTitle,
    type: EMPLOYMENT_LABEL[e.employmentType] ?? e.employmentType,
    location: e.location,
    start: monthYear(e.startDate) ?? "",
    end: e.isCurrent ? null : monthYear(e.endDate),
    description: e.shortDescription,
    responsibilities: resp.filter((r) => r.experienceId === e.id).map((r) => r.text),
    achievements: ach.filter((r) => r.experienceId === e.id).map((r) => r.text),
    tech: tech.filter((r) => r.experienceId === e.id).map((r) => r.name),
  }));
}

export async function getProjects(opts: { featuredOnly?: boolean } = {}) {
  "use cache";
  cacheTag("content");
  const where = opts.featuredOnly
    ? and(eq(schema.projects.status, "published"), eq(schema.projects.isFeatured, true))
    : eq(schema.projects.status, "published");
  const rows = await db
    .select()
    .from(schema.projects)
    .where(where)
    .orderBy(asc(schema.projects.sortOrder), asc(schema.projects.title));
  if (!rows.length) return [];
  const tech = await db
    .select()
    .from(schema.projectTechnologies)
    .where(inArray(schema.projectTechnologies.projectId, rows.map((r) => r.id)))
    .orderBy(asc(schema.projectTechnologies.sortOrder));
  return rows.map((p) => ({
    slug: p.slug,
    title: p.title,
    summary: p.shortDescription,
    category: p.category,
    thumbnailUrl: p.thumbnailUrl,
    featured: p.isFeatured,
    tech: tech.filter((t) => t.projectId === p.id).map((t) => t.name),
  }));
}

export async function getPublishedProjectSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("content");
  const rows = await db
    .select({ slug: schema.projects.slug })
    .from(schema.projects)
    .where(eq(schema.projects.status, "published"));
  return rows.map((r) => r.slug);
}

export async function getProjectBySlug(slug: string): Promise<ProjectViewData | null> {
  "use cache";
  cacheTag("content");
  const [p] = await db
    .select()
    .from(schema.projects)
    .where(and(eq(schema.projects.slug, slug), eq(schema.projects.status, "published")))
    .limit(1);
  if (!p) return null;
  const [tech, images] = await Promise.all([
    db
      .select()
      .from(schema.projectTechnologies)
      .where(eq(schema.projectTechnologies.projectId, p.id))
      .orderBy(asc(schema.projectTechnologies.sortOrder)),
    db
      .select()
      .from(schema.projectImages)
      .where(eq(schema.projectImages.projectId, p.id))
      .orderBy(asc(schema.projectImages.sortOrder)),
  ]);
  return {
    title: p.title,
    category: p.category,
    shortDescription: p.shortDescription,
    detailedDescription: p.detailedDescription,
    problemStatement: p.problemStatement,
    solution: p.solution,
    technicalImplementation: p.technicalImplementation,
    thumbnailUrl: p.thumbnailUrl,
    githubUrl: p.githubUrl,
    liveUrl: p.liveUrl,
    startDate: p.startDate,
    completionDate: p.completionDate,
    technologies: tech.map((t) => t.name),
    images: images.map((i) => ({ url: i.url, altText: i.altText })),
  };
}

export async function getAchievements() {
  "use cache";
  cacheTag("content");
  const rows = await db
    .select()
    .from(schema.achievements)
    .where(eq(schema.achievements.status, "published"))
    .orderBy(asc(schema.achievements.sortOrder));
  return rows.map((a) => ({
    id: a.id,
    title: a.title,
    org: a.organization,
    date: year(a.awardedOn),
    description: a.description,
    url: a.credentialUrl ?? a.fileUrl,
  }));
}

export async function getCertifications() {
  "use cache";
  cacheTag("content");
  const rows = await db
    .select()
    .from(schema.certifications)
    .where(eq(schema.certifications.status, "published"))
    .orderBy(asc(schema.certifications.sortOrder));
  return rows.map((c) => ({
    id: c.id,
    title: c.title,
    org: c.organization,
    date: year(c.issuedOn),
    url: c.credentialUrl ?? c.fileUrl,
  }));
}

export async function getEducation() {
  "use cache";
  cacheTag("content");
  const rows = await db
    .select()
    .from(schema.education)
    .where(eq(schema.education.status, "published"))
    .orderBy(asc(schema.education.sortOrder));
  return rows.map((e) => ({
    id: e.id,
    institution: e.institution,
    degree: e.degree,
    specialization: e.specialization,
    score: e.score,
    start: e.startYear,
    end: e.endYear,
    description: e.description,
  }));
}

export type PublicStats = {
  /** Whole years from the first published role to today / last end date. null if no roles. */
  years: number | null;
  roles: number;
  projects: number;
  skills: number;
  certifications: number;
};

/** Counts derived from published rows only: nothing here is hand-entered. */
export async function getStats(): Promise<PublicStats> {
  "use cache";
  cacheTag("content");
  const [[exp], [proj], [sk], [cert]] = await Promise.all([
    db
      .select({
        roles: count(),
        first: min(schema.experiences.startDate),
        lastEnd: max(schema.experiences.endDate),
        anyCurrent: sql<boolean>`coalesce(bool_or(${schema.experiences.isCurrent}), false)`,
        today: sql<string>`(now())::date::text`, // SQL clock: `new Date()` is unsafe during prerender
      })
      .from(schema.experiences)
      .where(eq(schema.experiences.status, "published")),
    db.select({ n: count() }).from(schema.projects).where(eq(schema.projects.status, "published")),
    db.select({ n: count() }).from(schema.skills).where(eq(schema.skills.enabled, true)),
    db
      .select({ n: count() })
      .from(schema.certifications)
      .where(eq(schema.certifications.status, "published")),
  ]);

  let years: number | null = null;
  if (exp.first) {
    const end = exp.anyCurrent ? exp.today : (exp.lastEnd ?? exp.today);
    const [y1, m1] = exp.first.split("-").map(Number);
    const [y2, m2] = end.split("-").map(Number);
    years = Math.max(0, Math.floor(((y2 - y1) * 12 + (m2 - m1)) / 12));
  }
  return { years, roles: exp.roles, projects: proj.n, skills: sk.n, certifications: cert.n };
}

export type SkillNode = {
  id: string;
  name: string;
  iconUrl: string | null;
  projects: { slug: string; title: string }[];
  experiences: { company: string; role: string }[];
};
export type SkillGroup = { id: string; name: string; skills: SkillNode[] };
export type SkillGraph = {
  groups: SkillGroup[];
  /** [skillIdA, skillIdB, weight]: skills listed together on the same project / experience. */
  links: [string, string, number][];
};

/**
 * Skills grouped by category, plus relationships derived from real usage: two skills are
 * related when they appear in the technology list of the same published project or role.
 */
export async function getSkillGraph(): Promise<SkillGraph> {
  "use cache";
  cacheTag("content");
  const cats = await db
    .select()
    .from(schema.skillCategories)
    .where(eq(schema.skillCategories.enabled, true))
    .orderBy(asc(schema.skillCategories.sortOrder), asc(schema.skillCategories.name));
  if (!cats.length) return { groups: [], links: [] };

  const [skillRows, projects, projTech, exps, expTech] = await Promise.all([
    db
      .select()
      .from(schema.skills)
      .where(
        and(
          eq(schema.skills.enabled, true),
          inArray(schema.skills.categoryId, cats.map((c) => c.id)),
        ),
      )
      .orderBy(asc(schema.skills.sortOrder), asc(schema.skills.name)),
    db
      .select({ id: schema.projects.id, slug: schema.projects.slug, title: schema.projects.title })
      .from(schema.projects)
      .where(eq(schema.projects.status, "published")),
    db.select().from(schema.projectTechnologies),
    db
      .select({
        id: schema.experiences.id,
        company: schema.experiences.company,
        role: schema.experiences.jobTitle,
      })
      .from(schema.experiences)
      .where(eq(schema.experiences.status, "published")),
    db.select().from(schema.experienceTechnologies),
  ]);

  const nodes = new Map<string, SkillNode>();
  const byName = new Map<string, string[]>();
  for (const s of skillRows) {
    nodes.set(s.id, { id: s.id, name: s.name, iconUrl: s.iconUrl, projects: [], experiences: [] });
    const key = s.name.trim().toLowerCase();
    byName.set(key, [...(byName.get(key) ?? []), s.id]);
  }

  const pair = new Map<string, number>();
  const link = (ids: string[]) => {
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const [a, b] = ids[i] < ids[j] ? [ids[i], ids[j]] : [ids[j], ids[i]];
        pair.set(`${a}|${b}`, (pair.get(`${a}|${b}`) ?? 0) + 1);
      }
  };
  const resolve = (names: string[]) => [
    ...new Set(names.flatMap((n) => byName.get(n.trim().toLowerCase()) ?? [])),
  ];

  for (const p of projects) {
    const ids = resolve(projTech.filter((t) => t.projectId === p.id).map((t) => t.name));
    ids.forEach((id) => nodes.get(id)!.projects.push({ slug: p.slug, title: p.title }));
    link(ids);
  }
  for (const e of exps) {
    const ids = resolve(expTech.filter((t) => t.experienceId === e.id).map((t) => t.name));
    ids.forEach((id) => nodes.get(id)!.experiences.push({ company: e.company, role: e.role }));
    link(ids);
  }

  const groups = cats
    .map((c) => ({
      id: c.id,
      name: c.name,
      skills: skillRows.filter((s) => s.categoryId === c.id).map((s) => nodes.get(s.id)!),
    }))
    .filter((g) => g.skills.length > 0);
  const links = [...pair.entries()].map(([k, w]) => {
    const [a, b] = k.split("|");
    return [a, b, w] as [string, string, number];
  });
  return { groups, links };
}
