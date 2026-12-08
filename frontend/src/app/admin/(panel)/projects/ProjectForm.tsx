"use client";

import { ImageListEditor } from "@/components/admin/ImageListEditor";
import { UrlField } from "@/components/admin/UrlField";
import { TagInput } from "@/components/admin/TagInput";
import { useAdminForm } from "@/components/admin/useAdminForm";
import { Field, FormActions, FormCard, FormMessage, inputCls } from "@/components/admin/ui";
import { saveProject } from "./actions";

export type ProjectFormData = {
  id?: string;
  status: "draft" | "published";
  title: string;
  slug: string;
  category: string;
  shortDescription: string;
  detailedDescription: string;
  problemStatement: string;
  solution: string;
  technicalImplementation: string;
  technologies: string[];
  thumbnailUrl: string;
  images: { url: string; alt: string }[];
  githubUrl: string;
  liveUrl: string;
  isFeatured: boolean;
  startDate: string;
  completionDate: string;
  sortOrder: string;
};

export const EMPTY_PROJECT: ProjectFormData = {
  status: "draft",
  title: "",
  slug: "",
  category: "",
  shortDescription: "",
  detailedDescription: "",
  problemStatement: "",
  solution: "",
  technicalImplementation: "",
  technologies: [],
  thumbnailUrl: "",
  images: [],
  githubUrl: "",
  liveUrl: "",
  isFeatured: false,
  startDate: "",
  completionDate: "",
  sortOrder: "",
};

export function ProjectForm({ initial }: { initial: ProjectFormData }) {
  const { state, pending, onSubmit } = useAdminForm(saveProject);
  const e = state.fieldErrors ?? {};
  const isNew = !initial.id;

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage state={state} />

      <FormCard title="Basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Project title *" error={e.title}>
            <input className={inputCls} name="title" defaultValue={initial.title} required maxLength={160} />
          </Field>
          <Field label="Slug" error={e.slug} hint="Used in the URL: /projects/your-slug. Leave blank to generate from the title.">
            <input className={inputCls} name="slug" defaultValue={initial.slug} maxLength={120} placeholder="my-project" />
          </Field>
          <Field label="Category" error={e.category}>
            <input className={inputCls} name="category" defaultValue={initial.category} maxLength={80} placeholder="Web, AI, Tools…" />
          </Field>
          <Field label="Display order" error={e.sortOrder} hint="Lower numbers come first. Blank keeps the current position.">
            <input className={inputCls} name="sortOrder" type="number" defaultValue={initial.sortOrder} />
          </Field>
        </div>
        <Field label="Short description" error={e.shortDescription} hint="Shown on the project card.">
          <textarea className={inputCls} name="shortDescription" rows={2} defaultValue={initial.shortDescription} maxLength={600} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isFeatured" defaultChecked={initial.isFeatured} className="h-4 w-4 accent-violet" />
          Featured project
        </label>
      </FormCard>

      <FormCard title="Details">
        <Field label="Detailed description" error={e.detailedDescription}>
          <textarea className={inputCls} name="detailedDescription" rows={6} defaultValue={initial.detailedDescription} maxLength={20000} />
        </Field>
        <Field label="Problem statement" error={e.problemStatement}>
          <textarea className={inputCls} name="problemStatement" rows={4} defaultValue={initial.problemStatement} maxLength={5000} />
        </Field>
        <Field label="Solution" error={e.solution}>
          <textarea className={inputCls} name="solution" rows={4} defaultValue={initial.solution} maxLength={5000} />
        </Field>
        <Field label="Technical implementation" error={e.technicalImplementation}>
          <textarea className={inputCls} name="technicalImplementation" rows={5} defaultValue={initial.technicalImplementation} maxLength={10000} />
        </Field>
        <TagInput
          name="technologies"
          label="Technologies and tools"
          initial={initial.technologies}
          error={e.technologies}
          hint="Press Enter or comma after each one."
        />
      </FormCard>

      <FormCard title="Media" description="Image upload from the browser arrives with storage in Phase 5; for now paste image URLs.">
        <Field label="Thumbnail URL" error={e.thumbnailUrl}>
          <UrlField name="thumbnailUrl" defaultValue={initial.thumbnailUrl} kind="image" />
        </Field>
        <ImageListEditor initial={initial.images} error={e.images} />
      </FormCard>

      <FormCard title="Links and dates">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="GitHub repository URL" error={e.githubUrl}>
            <input className={inputCls} name="githubUrl" type="url" defaultValue={initial.githubUrl} maxLength={2048} />
          </Field>
          <Field label="Live demo URL" error={e.liveUrl}>
            <input className={inputCls} name="liveUrl" type="url" defaultValue={initial.liveUrl} maxLength={2048} />
          </Field>
          <Field label="Start date" error={e.startDate}>
            <input className={inputCls} name="startDate" type="date" defaultValue={initial.startDate} />
          </Field>
          <Field label="Completion date" error={e.completionDate}>
            <input className={inputCls} name="completionDate" type="date" defaultValue={initial.completionDate} />
          </Field>
        </div>
      </FormCard>

      <FormActions
        pending={pending}
        isNew={isNew}
        status={initial.status}
        cancelHref="/admin/projects"
        previewHref={initial.id ? `/admin/projects/${initial.id}/preview` : undefined}
      />
    </form>
  );
}
