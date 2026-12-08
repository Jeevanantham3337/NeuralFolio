import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { Chip, Section } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { TiltCard } from "@/components/ui/TiltCard";
import type { getProjects } from "@/server/content";

type Project = Awaited<ReturnType<typeof getProjects>>[number];

function Thumb({ p, className }: { p: Project; className: string }) {
  const inner = p.thumbnailUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={p.thumbnailUrl}
      alt={`${p.title} thumbnail`}
      loading="lazy"
      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
    />
  ) : (
    <div
      aria-hidden
      className="h-full w-full bg-gradient-to-br from-electric/30 via-violet/25 to-cyan/20 transition-transform duration-700 ease-out group-hover:scale-105"
    />
  );
  return (
    // Shared element: morphs into the thumbnail on /projects/[slug] where View Transitions are supported.
    <ViewTransition name={`project-${p.slug}`} share="morph" default="none">
      <div className={`overflow-hidden rounded-xl ${className}`}>{inner}</div>
    </ViewTransition>
  );
}

function Meta({ p, large }: { p: Project; large?: boolean }) {
  return (
    <>
      <div className="flex items-center gap-2">
        {p.category && (
          <span className="font-mono text-[11px] uppercase tracking-widest text-cyan">{p.category}</span>
        )}
        {p.featured && !large && (
          <span className="rounded-full bg-violet/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-violet">
            Featured
          </span>
        )}
      </div>
      <h3 className={`mt-1 font-semibold ${large ? "text-2xl sm:text-3xl" : "text-lg"}`}>{p.title}</h3>
      <p className={`mt-2 flex-1 text-muted ${large ? "text-base" : "text-sm"}`}>{p.summary}</p>
      {p.tech.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {p.tech.map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
        </div>
      )}
    </>
  );
}

const linkRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

export function ProjectShowcase({ items }: { items: Project[] }) {
  if (items.length === 0) return null;
  // The first project flagged "featured" in the CMS gets the large layout.
  const hero = items.find((p) => p.featured);
  const rest = hero ? items.filter((p) => p !== hero) : items;

  return (
    <Section id="projects" eyebrow="04 / Projects" title="Featured projects">
      <div className="space-y-6">
        {hero && (
          <Reveal>
            <TiltCard className="glass rounded-3xl" tilt={0.5}>
              <Link
                href={`/projects/${hero.slug}`}
                className={`grid h-full gap-6 rounded-3xl p-5 sm:p-7 lg:grid-cols-2 lg:items-center ${linkRing}`}
              >
                <Thumb p={hero} className="aspect-video w-full" />
                <div className="flex h-full flex-col">
                  <span className="mb-3 w-fit rounded-full bg-gradient-to-r from-electric to-violet px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-white">
                    Featured project
                  </span>
                  <Meta p={hero} large />
                  <span className="mt-5 inline-flex items-center gap-1 text-sm text-cyan transition-all group-hover:gap-2">
                    View case study <ArrowUpRight size={16} />
                  </span>
                </div>
              </Link>
            </TiltCard>
          </Reveal>
        )}
        {rest.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.06}>
                <TiltCard className="glass rounded-2xl">
                  <Link href={`/projects/${p.slug}`} className={`flex h-full flex-col rounded-2xl p-6 ${linkRing}`}>
                    <Thumb p={p} className="mb-5 aspect-video w-full" />
                    <Meta p={p} />
                    <ArrowUpRight
                      size={18}
                      aria-hidden
                      className="absolute right-5 top-5 text-white/0 transition group-hover:text-white/80"
                    />
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
