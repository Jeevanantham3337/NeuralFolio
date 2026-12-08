import { count, desc, eq, isNull } from "drizzle-orm";
import { FolderPlus, Briefcase, Award, Sparkles } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import {
  achievements,
  contactMessages,
  experiences,
  projects,
  skills,
} from "@/server/db/schema";

async function stats() {
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const [totalProjects, published, drafts, totalExperiences, totalSkills, totalAchievements, unread] =
    await Promise.all([
      n(db.select({ n: count() }).from(projects)),
      n(db.select({ n: count() }).from(projects).where(eq(projects.status, "published"))),
      n(db.select({ n: count() }).from(projects).where(eq(projects.status, "draft"))),
      n(db.select({ n: count() }).from(experiences)),
      n(db.select({ n: count() }).from(skills)),
      n(db.select({ n: count() }).from(achievements)),
      n(db.select({ n: count() }).from(contactMessages).where(isNull(contactMessages.readAt))),
    ]);
  return { totalProjects, published, drafts, totalExperiences, totalSkills, totalAchievements, unread };
}

export default async function Overview() {
  await requireAdmin(); // defence in depth: don't rely on the layout alone
  const [s, recent] = await Promise.all([
    stats(),
    db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(5),
  ]);

  const cards = [
    ["Total projects", s.totalProjects],
    ["Published projects", s.published],
    ["Draft projects", s.drafts],
    ["Experiences", s.totalExperiences],
    ["Skills", s.totalSkills],
    ["Achievements", s.totalAchievements],
  ] as const;

  const actions = [
    { href: "/admin/projects/new", label: "Add New Project", icon: FolderPlus },
    { href: "/admin/experience/new", label: "Add Experience", icon: Briefcase },
    { href: "/admin/achievements/new", label: "Add Achievement", icon: Award },
    { href: "/admin/skills", label: "Manage Skills", icon: Sparkles },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted">Manage everything shown on your public portfolio.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="glass rounded-2xl p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted">Quick actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map(({ href, label, icon: Icon }) => (
            // Plain anchors until those pages exist (Phase 4) so prefetch doesn't hit 404s.
            <a key={href} href={href} className="glass flex items-center gap-3 rounded-xl p-4 text-sm transition hover:bg-white/10">
              <Icon size={18} className="text-cyan" /> {label}
            </a>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted">Recent messages</h2>
          {s.unread > 0 && <span className="rounded-full bg-violet/20 px-2.5 py-0.5 text-xs text-violet">{s.unread} unread</span>}
        </div>
        {recent.length === 0 ? (
          <p className="glass rounded-2xl p-5 text-sm text-muted">No messages yet.</p>
        ) : (
          <ul className="glass divide-y divide-white/5 rounded-2xl">
            {recent.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4 p-4 text-sm">
                <div className="min-w-0">
                  <p className={`truncate ${m.readAt ? "text-slate-300" : "font-medium"}`}>{m.subject}</p>
                  <p className="truncate text-xs text-muted">{m.name} · {m.email}</p>
                </div>
                <time className="shrink-0 text-xs text-muted" dateTime={m.createdAt.toISOString()}>
                  {m.createdAt.toISOString().slice(0, 10)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
