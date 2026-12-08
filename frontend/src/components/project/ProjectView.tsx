import { ViewTransition } from "react";
import { ExternalLink, Code2 } from "lucide-react";
import { Chip } from "@/components/ui/Section";

export type ProjectViewData = {
  title: string;
  category: string | null;
  shortDescription: string;
  detailedDescription: string;
  problemStatement: string;
  solution: string;
  technicalImplementation: string;
  thumbnailUrl: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  startDate: string | null;
  completionDate: string | null;
  technologies: string[];
  images: { url: string; altText: string }[];
};

function Block({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <section className="glass rounded-2xl p-6">
      <h2 className="font-mono text-xs uppercase tracking-widest text-cyan">{title}</h2>
      <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-300">{text}</p>
    </section>
  );
}

/** Shared by the admin preview and (Phase 5) the public /projects/[slug] page. */
export function ProjectView({
  project: p,
  transitionName,
}: {
  project: ProjectViewData;
  /** Shared-element name; must match the card thumbnail on the home page. */
  transitionName?: string;
}) {
  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <header>
        {p.category && <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan">{p.category}</p>}
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">{p.title}</h1>
        {p.shortDescription && <p className="mt-4 text-lg text-muted">{p.shortDescription}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
          {p.githubUrl && (
            <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 hover:bg-white/10">
              <Code2 size={16} /> Source
            </a>
          )}
          {p.liveUrl && (
            <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-electric to-violet px-4 py-2 font-medium text-white">
              <ExternalLink size={16} /> Live demo
            </a>
          )}
          {(p.startDate || p.completionDate) && (
            <span className="font-mono text-xs text-muted">
              {p.startDate ?? "?"} – {p.completionDate ?? "ongoing"}
            </span>
          )}
        </div>
      </header>

      {p.thumbnailUrl && (() => {
        // eslint-disable-next-line @next/next/no-img-element
        const img = <img src={p.thumbnailUrl} alt={`${p.title} thumbnail`} className="aspect-video w-full rounded-2xl border border-white/10 object-cover" />;
        return transitionName ? (
          <ViewTransition name={transitionName} share="morph" default="none">
            {img}
          </ViewTransition>
        ) : (
          img
        );
      })()}

      <Block title="Overview" text={p.detailedDescription} />
      <Block title="Problem" text={p.problemStatement} />
      <Block title="Solution" text={p.solution} />
      <Block title="Technical implementation" text={p.technicalImplementation} />

      {p.technologies.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {p.technologies.map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
        </div>
      )}

      {p.images.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {p.images.map((img) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={img.url} src={img.url} alt={img.altText} className="rounded-2xl border border-white/10" />
          ))}
        </div>
      )}
    </article>
  );
}
