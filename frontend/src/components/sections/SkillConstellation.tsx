"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { SkillGraph, SkillNode } from "@/server/content";

const COLORS = ["#3b82f6", "#8b5cf6", "#22d3ee", "#a78bfa", "#38bdf8", "#818cf8"];

type Hover = { kind: "skill" | "group"; id: string } | null;

type Placed = {
  node: SkillNode;
  groupId: string;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  dx: number;
  dy: number;
};

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/**
 * Constellation of skills. Categories are hubs; skills orbit their hub. Lines between skills
 * come from real usage (listed together on a project / role), never from invented levels.
 */
export function SkillConstellation({ graph }: { graph: SkillGraph }) {
  const { groups, links } = graph;
  const [hover, setHover] = useState<Hover>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const model = useMemo(() => {
    const n = groups.length;
    const extra = Math.max(0, n - 6) * 60;
    const W = 1240 + extra;
    const H = 800 + extra * 0.6;
    const cx = W / 2;
    const cy = H / 2;
    const rx = n <= 1 ? 0 : 390 + extra * 0.5;
    const ry = n <= 1 ? 0 : 250 + extra * 0.3;

    const hubs = groups.map((g, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(n, 1);
      return { id: g.id, name: g.name, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, color: COLORS[i % COLORS.length], labelDy: 96 };
    });

    const placed = new Map<string, Placed>();
    groups.forEach((g, gi) => {
      const hub = hubs[gi];
      const cap = 9;
      g.skills.forEach((s, j) => {
        const ring = Math.floor(j / cap);
        const idx = j % cap;
        const inRing = Math.min(cap, g.skills.length - ring * cap);
        const r = (inRing === 1 && ring === 0 ? 0 : 105) + ring * 60;
        // Fan skills around the hub, leaving the bottom free for the category label.
        const gap = (55 * Math.PI) / 180;
        const start = Math.PI / 2 + gap;
        const sweep = 2 * Math.PI - 2 * gap;
        const a =
          inRing === 1
            ? -Math.PI / 2
            : start + (sweep * idx) / (inRing - 1) + (ring % 2 ? sweep / (2 * (inRing - 1)) : 0);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        placed.set(s.id, {
          node: s,
          groupId: g.id,
          x: hub.x + ca * r,
          y: hub.y + sa * r,
          anchor: r === 0 ? "middle" : ca > 0.25 ? "start" : ca < -0.25 ? "end" : "middle",
          dx: r === 0 ? 0 : ca > 0.25 ? 10 : ca < -0.25 ? -10 : 0,
          dy: r === 0 ? 22 : Math.abs(ca) <= 0.25 ? (sa > 0 ? 18 : -10) : 4,
        });
      });
    });

    const adj = new Map<string, Map<string, number>>();
    const add = (a: string, b: string, w: number) => {
      if (!adj.has(a)) adj.set(a, new Map());
      adj.get(a)!.set(b, w);
    };
    const groupOf = (id: string) => placed.get(id)?.groupId;
    const groupLinks = new Map<string, number>();
    const edges: { a: string; b: string; w: number }[] = [];
    for (const [a, b, w] of links) {
      if (!placed.has(a) || !placed.has(b)) continue;
      add(a, b, w);
      add(b, a, w);
      edges.push({ a, b, w });
      const ga = groupOf(a)!;
      const gb = groupOf(b)!;
      if (ga !== gb) {
        const k = ga < gb ? `${ga}|${gb}` : `${gb}|${ga}`;
        groupLinks.set(k, (groupLinks.get(k) ?? 0) + w);
      }
    }
    return { W, H, hubs, placed, adj, edges, groupLinks };
  }, [groups, links]);

  const activeKind = hover?.kind ?? (selected ? "skill" : null);
  const activeId = hover?.id ?? selected;
  const active = useMemo<Hover>(
    () => (activeKind && activeId ? { kind: activeKind, id: activeId } : null),
    [activeKind, activeId],
  );

  const lit = useMemo(() => {
    if (!active) return null;
    const skills = new Set<string>();
    const gs = new Set<string>();
    if (active.kind === "skill") {
      skills.add(active.id);
      model.adj.get(active.id)?.forEach((_, id) => skills.add(id));
    } else {
      for (const p of model.placed.values()) {
        if (p.groupId === active.id) {
          skills.add(p.node.id);
          model.adj.get(p.node.id)?.forEach((_, id) => skills.add(id));
        }
      }
      skills.forEach((id) => gs.add(model.placed.get(id)!.groupId));
    }
    skills.forEach((id) => gs.add(model.placed.get(id)!.groupId));
    if (active.kind === "group") gs.add(active.id);
    return { skills, groups: gs };
  }, [active, model]);

  const edgeLit = (a: string, b: string) => {
    if (!active) return false;
    if (active.kind === "skill") return a === active.id || b === active.id;
    return model.placed.get(a)?.groupId === active.id || model.placed.get(b)?.groupId === active.id;
  };

  const shown = hover?.kind === "skill" ? hover.id : selected;
  const detail = shown ? model.placed.get(shown) : undefined;
  const groupName = (id: string) => groups.find((g) => g.id === id)?.name ?? "";
  const relatedNames = detail
    ? [...(model.adj.get(detail.node.id)?.entries() ?? [])]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 8)
        .map(([id]) => model.placed.get(id)!.node.name)
    : [];

  const skillProps = (id: string) => ({
    onPointerEnter: (e: React.PointerEvent) => e.pointerType !== "touch" && setHover({ kind: "skill", id }),
    onPointerLeave: () => setHover(null),
    onFocus: () => setHover({ kind: "skill", id }),
    onBlur: () => setHover(null),
    onClick: () => setSelected((s) => (s === id ? null : id)),
  });

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        {/* Desktop / tablet: constellation */}
        <div className="glass hidden overflow-hidden rounded-3xl p-2 md:block">
          <svg viewBox={`0 0 ${model.W} ${model.H}`} className="h-auto w-full" role="group" aria-label="Skills grouped by category">
            {/* category-to-category relationships */}
            {[...model.groupLinks.entries()].map(([k, w]) => {
              const [ga, gb] = k.split("|");
              const a = model.hubs.find((h) => h.id === ga)!;
              const b = model.hubs.find((h) => h.id === gb)!;
              const on = lit ? lit.groups.has(ga) && lit.groups.has(gb) : true;
              return (
                <line
                  key={k}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#8b5cf6"
                  strokeDasharray="3 6"
                  strokeWidth={1}
                  opacity={on ? Math.min(0.12 + w * 0.06, 0.4) : 0.04}
                  className="transition-opacity duration-300"
                />
              );
            })}
            {/* hub -> skill spokes */}
            {[...model.placed.values()].map((p) => {
              const hub = model.hubs.find((h) => h.id === p.groupId)!;
              const on = lit ? lit.skills.has(p.node.id) : true;
              return (
                <line
                  key={`s-${p.node.id}`}
                  x1={hub.x}
                  y1={hub.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={hub.color}
                  strokeWidth={0.8}
                  opacity={on ? 0.28 : 0.05}
                  className="transition-opacity duration-300"
                />
              );
            })}
            {/* usage-based skill relationships */}
            {model.edges.map(({ a, b, w }) => {
              const pa = model.placed.get(a)!;
              const pb = model.placed.get(b)!;
              const on = edgeLit(a, b);
              return (
                <line
                  key={`${a}-${b}`}
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={on ? "#22d3ee" : "#94a3b8"}
                  strokeWidth={on ? 1.6 : 0.8}
                  opacity={on ? 0.9 : active ? 0.05 : Math.min(0.1 + w * 0.05, 0.3)}
                  className="transition-opacity duration-300"
                />
              );
            })}
            {/* hubs */}
            {model.hubs.map((h) => {
              const on = lit ? lit.groups.has(h.id) : true;
              return (
                <g
                  key={h.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${h.name} category`}
                  onPointerEnter={(e) => e.pointerType !== "touch" && setHover({ kind: "group", id: h.id })}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover({ kind: "group", id: h.id })}
                  onBlur={() => setHover(null)}
                  opacity={on ? 1 : 0.25}
                  className="cursor-pointer outline-none transition-opacity duration-300 focus-visible:[&>circle:first-child]:stroke-white"
                >
                  <circle cx={h.x} cy={h.y} r={26} fill={h.color} opacity={0.12} />
                  <circle cx={h.x} cy={h.y} r={9} fill={h.color} stroke="transparent" strokeWidth={2} />
                  <text x={h.x} y={h.y + h.labelDy} textAnchor="middle" fontSize={11} fill="#e8ebf3" className="pointer-events-none select-none font-mono uppercase" letterSpacing={1}>
                    {truncate(h.name, 30)}
                  </text>
                </g>
              );
            })}
            {/* skills */}
            {[...model.placed.values()].map((p) => {
              const hub = model.hubs.find((h) => h.id === p.groupId)!;
              const on = lit ? lit.skills.has(p.node.id) : true;
              const isSel = selected === p.node.id;
              const isActive = active?.kind === "skill" && active.id === p.node.id;
              return (
                <g
                  key={p.node.id}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSel}
                  aria-label={`${p.node.name}, ${groupName(p.groupId)}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected((s) => (s === p.node.id ? null : p.node.id));
                    }
                  }}
                  {...skillProps(p.node.id)}
                  opacity={on ? 1 : 0.2}
                  className="cursor-pointer outline-none transition-opacity duration-300"
                >
                  <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
                  {p.node.iconUrl ? (
                    <>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isActive || isSel ? 15 : 13}
                        fill="#e8ebf3"
                        stroke={isSel ? "#fff" : hub.color}
                        strokeWidth={1.5}
                        className="transition-all duration-200"
                      />
                      <image
                        href={p.node.iconUrl}
                        x={p.x - 9}
                        y={p.y - 9}
                        width={18}
                        height={18}
                        preserveAspectRatio="xMidYMid meet"
                      />
                    </>
                  ) : (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isActive || isSel ? 7 : 5}
                      fill={hub.color}
                      stroke={isSel ? "#fff" : "transparent"}
                      strokeWidth={1.5}
                      className="transition-all duration-200"
                    />
                  )}
                  <text
                    x={p.x + p.dx + (p.node.iconUrl ? (p.anchor === "start" ? 8 : p.anchor === "end" ? -8 : 0) : 0)}
                    y={p.y + p.dy + (p.node.iconUrl && p.anchor === "middle" ? (p.dy > 0 ? 10 : -8) : 0)}
                    textAnchor={p.anchor}
                    fontSize={12}
                    fill={isActive || isSel ? "#fff" : "#cbd5e1"}
                    className="pointer-events-none select-none"
                  >
                    {p.node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Mobile: grouped, tappable list sharing the same state */}
        <div className="space-y-3 md:hidden">
          {groups.map((g, gi) => (
            <div key={g.id} className="glass rounded-2xl p-4">
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS[gi % COLORS.length] }} />
                {g.name}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {g.skills.map((s) => {
                  const on = lit ? lit.skills.has(s.id) : true;
                  const isSel = selected === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => setSelected((x) => (x === s.id ? null : s.id))}
                      className={`rounded-full border px-3 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-cyan ${
                        isSel
                          ? "border-cyan bg-cyan/15 text-white"
                          : on
                            ? "border-white/10 bg-white/5 text-slate-300"
                            : "border-white/5 bg-white/0 text-slate-500"
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Details */}
      <aside aria-live="polite" className="glass h-fit rounded-3xl p-5 lg:sticky lg:top-24">
        {detail ? (
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-cyan">{groupName(detail.groupId)}</p>
            <h3 className="mt-1 flex items-center gap-2 text-xl font-semibold">
              {detail.node.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.node.iconUrl} alt="" className="h-6 w-6 object-contain" />
              )}
              {detail.node.name}
            </h3>
            {detail.node.projects.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-muted">Used in projects</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {detail.node.projects.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/projects/${p.slug}`} className="text-slate-200 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan">
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {detail.node.experiences.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-muted">Applied in roles</p>
                <ul className="mt-1 space-y-1 text-sm text-slate-200">
                  {detail.node.experiences.map((e) => (
                    <li key={`${e.company}-${e.role}`}>
                      {e.role} <span className="text-muted">· {e.company}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {relatedNames.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-muted">Often used with</p>
                <p className="mt-1 text-sm text-slate-200">{relatedNames.join(", ")}</p>
              </div>
            )}
            {detail.node.projects.length === 0 && detail.node.experiences.length === 0 && (
              <p className="mt-3 text-sm text-muted">Not linked to a project or role yet.</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">
            Hover, focus or tap a skill to see where it&apos;s been used and what it&apos;s paired with.
          </p>
        )}
      </aside>
    </div>
  );
}
