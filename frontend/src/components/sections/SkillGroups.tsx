import { Reveal } from "@/components/ui/Reveal";
import type { SkillGraph } from "@/server/content";

const COLORS = ["#3b82f6", "#8b5cf6", "#22d3ee", "#a78bfa", "#38bdf8", "#818cf8"];

/** Logo-free skill presentation: accent-coloured category cards with monogram chips. */
export function SkillGroups({ graph }: { graph: SkillGraph }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {graph.groups.map((g, i) => {
        const color = COLORS[i % COLORS.length];
        return (
          <Reveal key={g.id}>
            <div
              className="glass group relative h-full overflow-hidden rounded-2xl p-6 transition duration-300 hover:-translate-y-1"
              style={{ ["--accent" as string]: color }}
            >
              <div
                className="absolute inset-x-0 top-0 h-px"
                style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
              />
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-20 blur-3xl transition group-hover:opacity-40"
                style={{ background: color }}
              />
              <div className="relative flex items-center gap-3">
                <span
                  className="font-mono text-3xl font-bold leading-none"
                  style={{ color, opacity: 0.7 }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-semibold">{g.name}</h3>
              </div>
              <div className="relative mt-5 flex flex-wrap gap-2">
                {g.skills.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 py-1.5 pl-1.5 pr-3 text-sm text-slate-200 transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:bg-white/10"
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-lg font-mono text-[11px] font-bold"
                      style={{ background: `${color}33`, color }}
                    >
                      {s.name.charAt(0).toUpperCase()}
                    </span>
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}
