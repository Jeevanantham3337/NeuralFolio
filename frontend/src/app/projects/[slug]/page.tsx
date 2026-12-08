import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectView } from "@/components/project/ProjectView";
import { getProjectBySlug, getPublishedProjectSlugs } from "@/server/content";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = await getPublishedProjectSlugs();
  // cacheComponents requires at least one entry; a non-existent slug resolves to notFound().
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) return { title: "Project not found" };
  return {
    title: p.title,
    description: p.shortDescription || undefined,
    openGraph: {
      title: p.title,
      description: p.shortDescription || undefined,
      type: "article",
      images: p.thumbnailUrl ? [{ url: p.thumbnailUrl }] : undefined,
    },
  };
}

async function Project({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  return <ProjectView project={project} transitionName={`project-${slug}`} />;
}

export default function ProjectPage({ params }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <Link href="/#projects" className="mb-8 inline-block text-sm text-muted hover:text-white">
        ← Back to projects
      </Link>
      <Suspense fallback={null}>
        <Project params={params} />
      </Suspense>
    </main>
  );
}
