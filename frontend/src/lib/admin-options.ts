/** Built-in skill icon keys the admin can pick from (rendered on the public site in Phase 5). */
export const SKILL_ICON_KEYS = [
  "code",
  "brain",
  "server",
  "database",
  "cloud",
  "layout",
  "cpu",
  "git",
  "terminal",
  "globe",
  "shield",
  "layers",
  "wrench",
  "chart",
  "box",
  "smartphone",
] as const;

export type SkillIconKey = (typeof SKILL_ICON_KEYS)[number];

export const EMPLOYMENT_TYPES = [
  ["full_time", "Full-time"],
  ["part_time", "Part-time"],
  ["contract", "Contract"],
  ["internship", "Internship"],
  ["freelance", "Freelance"],
] as const;
