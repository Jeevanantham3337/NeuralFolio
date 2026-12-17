import { Section } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { SkillConstellation } from "@/components/sections/SkillConstellation";
import { SkillGroups } from "@/components/sections/SkillGroups";
import { ExperienceTimeline } from "@/components/sections/ExperienceTimeline";
import type {
  SkillGraph,
  getAchievements,
  getCertifications,
  getEducation,
  getExperiences,
} from "@/server/content";

type Items<T extends (...a: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

// Set to true once logos are ready to switch back to the constellation graph.
const USE_SKILL_GRAPH = true;

export function Skills({ graph }: { graph: SkillGraph }) {
  if (graph.groups.length === 0) return null;
  return (
    <Section id="skills" eyebrow="02 / Skills" title="Technical skills">
      {USE_SKILL_GRAPH ? <SkillConstellation graph={graph} /> : <SkillGroups graph={graph} />}
    </Section>
  );
}

export function Experience({ items }: { items: Items<typeof getExperiences> }) {
  if (items.length === 0) return null;
  return (
    <Section id="experience" eyebrow="03 / Experience" title="Professional experience">
      <ExperienceTimeline items={items} />
    </Section>
  );
}

export function Achievements({ items }: { items: Items<typeof getAchievements> }) {
  if (items.length === 0) return null;
  return (
    <Section id="achievements" eyebrow="05 / Achievements" title="Achievements">
      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((a) => (
          <Reveal key={a.id}>
            <div className="glass h-full rounded-2xl p-6">
              {a.date && <p className="font-mono text-xs text-cyan">{a.date}</p>}
              <h3 className="mt-1 font-semibold">{a.title}</h3>
              {a.org && <p className="text-sm text-muted">{a.org}</p>}
              {a.description && <p className="mt-3 text-sm text-slate-300">{a.description}</p>}
              {a.url && (
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs text-cyan hover:underline">
                  View credential
                </a>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Education({ items }: { items: Items<typeof getEducation> }) {
  if (items.length === 0) return null;
  return (
    <Section id="education" eyebrow="06 / Education" title="Education">
      <div className="space-y-5">
        {items.map((e) => (
          <Reveal key={e.id}>
            <div className="glass rounded-2xl p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold">
                  {[e.degree, e.specialization].filter(Boolean).join(", ")}
                </h3>
                {(e.start || e.end) && (
                  <span className="font-mono text-xs text-cyan">{e.start ?? "?"} – {e.end ?? "Present"}</span>
                )}
              </div>
              <p className="text-sm text-muted">{[e.institution, e.score].filter(Boolean).join(" · ")}</p>
              {e.description && <p className="mt-3 text-sm text-slate-300">{e.description}</p>}
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Certifications({ items }: { items: Items<typeof getCertifications> }) {
  if (items.length === 0) return null;
  return (
    <Section id="certifications" eyebrow="07 / Certifications" title="Certifications">
      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((c) => {
          const body = (
            <>
              <h3 className="font-semibold">{c.title}</h3>
              <p className="text-sm text-muted">{[c.org, c.date].filter(Boolean).join(" · ")}</p>
            </>
          );
          return (
            <Reveal key={c.id}>
              {c.url ? (
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="glass block rounded-2xl p-6 transition hover:bg-white/10">
                  {body}
                </a>
              ) : (
                <div className="glass block rounded-2xl p-6">{body}</div>
              )}
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}
