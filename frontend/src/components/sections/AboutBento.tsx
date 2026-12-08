import { Code2, Download, Mail, Network } from "lucide-react";
import { Chip, Section } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { Spotlight } from "@/components/ui/Spotlight";
import { CountUp } from "@/components/ui/CountUp";
import type { PublicProfile, PublicStats } from "@/server/content";

const card = "glass h-full rounded-3xl p-6";
const label = "font-mono text-[11px] uppercase tracking-widest text-cyan";
const STAT_COLS: Record<number, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

/** Bento layout. Every cell is driven by profile / aggregate rows; empty cells are omitted. */
export function AboutBento({ profile, stats }: { profile: PublicProfile; stats: PublicStats }) {
  const hasText = Boolean(profile.intro || profile.bio);
  const statItems = [
    stats.years !== null && stats.years > 0 ? { v: stats.years, l: "Years of experience", plus: true } : null,
    stats.projects > 0 ? { v: stats.projects, l: stats.projects === 1 ? "Project" : "Projects", plus: false } : null,
    stats.skills > 0 ? { v: stats.skills, l: "Technologies", plus: false } : null,
    stats.certifications > 0
      ? { v: stats.certifications, l: stats.certifications === 1 ? "Certification" : "Certifications", plus: false }
      : null,
  ].filter((s): s is { v: number; l: string; plus: boolean } => s !== null);

  if (!hasText && profile.interests.length === 0 && statItems.length === 0) return null;

  const links = [
    profile.github && { href: profile.github, label: "GitHub", icon: <Code2 size={16} /> },
    profile.linkedin && { href: profile.linkedin, label: "LinkedIn", icon: <Network size={16} /> },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  return (
    <Section id="about" eyebrow="01 / About" title="About me">
      <div className="grid grid-flow-dense gap-4 md:grid-cols-4">
        {hasText && (
          <Reveal className="md:col-span-2 md:row-span-2">
            <Spotlight className="h-full rounded-3xl">
              <div className={`${card} flex flex-col justify-center`}>
                <p className={label}>Introduction</p>
                {profile.intro && <p className="mt-3 text-xl leading-snug text-slate-100 sm:text-2xl">{profile.intro}</p>}
                {profile.bio && (
                  <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{profile.bio}</p>
                )}
              </div>
            </Spotlight>
          </Reveal>
        )}

        <Reveal delay={0.05} className="md:row-span-2">
          <div className="glass relative flex h-full min-h-72 flex-col justify-end overflow-hidden rounded-3xl">
            {profile.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.imageUrl}
                alt={`Portrait of ${profile.fullName}`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div
                aria-hidden
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-electric/30 via-violet/25 to-cyan/20 text-6xl font-semibold text-white/70"
              >
                {initials(profile.fullName)}
              </div>
            )}
            <div className="relative bg-gradient-to-t from-background/95 via-background/60 to-transparent p-5 pt-16">
              <p className="font-semibold">{profile.fullName}</p>
              <p className="text-sm text-cyan">{profile.title}</p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="md:row-span-2">
          <div className={`${card} flex flex-col`}>
            <p className={label}>Role</p>
            <p className="mt-2 font-medium">{profile.title}</p>
            <p className={`${label} mt-6`}>Find me</p>
            <ul className="mt-2 text-sm">
              <li>
                <a
                  href={`mailto:${profile.email}`}
                  className="flex items-center gap-2 py-1.5 break-all text-slate-200 transition hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                >
                  <Mail size={16} className="shrink-0" /> {profile.email}
                </a>
              </li>
              {links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 py-1.5 text-slate-200 transition hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    {l.icon} {l.label}
                  </a>
                </li>
              ))}
              {profile.resumeUrl && (
                <li>
                  <a
                    href={profile.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 py-1.5 text-slate-200 transition hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    <Download size={16} /> Resume
                  </a>
                </li>
              )}
            </ul>
          </div>
        </Reveal>

        {profile.interests.length > 0 && (
          <Reveal delay={0.05} className="md:col-span-2">
            <div className={card}>
              <p className={label}>Areas of interest</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {profile.interests.map((i) => (
                  <Chip key={i}>{i}</Chip>
                ))}
              </div>
            </div>
          </Reveal>
        )}

        {statItems.length > 0 && (
          <Reveal delay={0.1} className="md:col-span-2">
            <div className={`${card} grid grid-cols-2 gap-4 ${STAT_COLS[Math.min(statItems.length, 4)]}`}>
              {statItems.map((s) => (
                <div key={s.l}>
                  <p className="text-3xl font-semibold text-gradient">
                    <CountUp value={s.v} />
                    {s.plus && "+"}
                  </p>
                  <p className="mt-1 text-xs text-muted">{s.l}</p>
                </div>
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </Section>
  );
}
