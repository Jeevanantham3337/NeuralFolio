"use client";

import { useState } from "react";
import { ListEditor } from "@/components/admin/ListEditor";
import { TagInput } from "@/components/admin/TagInput";
import { useAdminForm } from "@/components/admin/useAdminForm";
import { UrlField } from "@/components/admin/UrlField";
import { Field, FormActions, FormCard, FormMessage, inputCls } from "@/components/admin/ui";
import { EMPLOYMENT_TYPES } from "@/lib/admin-options";
import { saveExperience } from "./actions";

export type ExperienceFormData = {
  id?: string;
  status: "draft" | "published";
  company: string;
  jobTitle: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  logoUrl: string;
  shortDescription: string;
  responsibilities: string[];
  achievements: string[];
  technologies: string[];
  sortOrder: string;
};

export const EMPTY_EXPERIENCE: ExperienceFormData = {
  status: "draft",
  company: "",
  jobTitle: "",
  employmentType: "full_time",
  location: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  logoUrl: "",
  shortDescription: "",
  responsibilities: [""],
  achievements: [],
  technologies: [],
  sortOrder: "",
};

export function ExperienceForm({ initial }: { initial: ExperienceFormData }) {
  const { state, pending, onSubmit } = useAdminForm(saveExperience);
  const [current, setCurrent] = useState(initial.isCurrent);
  const e = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage state={state} />

      <FormCard title="Role">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Company name *" error={e.company}>
            <input className={inputCls} name="company" defaultValue={initial.company} required maxLength={160} />
          </Field>
          <Field label="Job title *" error={e.jobTitle}>
            <input className={inputCls} name="jobTitle" defaultValue={initial.jobTitle} required maxLength={160} />
          </Field>
          <Field label="Employment type" error={e.employmentType}>
            <select className={inputCls} name="employmentType" defaultValue={initial.employmentType}>
              {EMPLOYMENT_TYPES.map(([value, label]) => (
                <option key={value} value={value} className="bg-surface">
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Location" error={e.location}>
            <input className={inputCls} name="location" defaultValue={initial.location} maxLength={160} />
          </Field>
          <Field label="Start date *" error={e.startDate}>
            <input className={inputCls} name="startDate" type="date" defaultValue={initial.startDate} required />
          </Field>
          <Field label="End date" error={e.endDate}>
            <input className={inputCls} name="endDate" type="date" defaultValue={initial.endDate} disabled={current} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isCurrent"
            checked={current}
            onChange={(ev) => setCurrent(ev.target.checked)}
            className="h-4 w-4 accent-violet"
          />
          Currently working here
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Company logo URL" error={e.logoUrl} hint="Upload arrives with storage in Phase 5.">
            <UrlField name="logoUrl" defaultValue={initial.logoUrl} kind="image" />
          </Field>
          <Field label="Display order" error={e.sortOrder} hint="Lower numbers come first. Blank keeps the current position.">
            <input className={inputCls} name="sortOrder" type="number" defaultValue={initial.sortOrder} />
          </Field>
        </div>
        <Field label="Short description" error={e.shortDescription}>
          <textarea className={inputCls} name="shortDescription" rows={3} defaultValue={initial.shortDescription} maxLength={1000} />
        </Field>
      </FormCard>

      <FormCard title="Responsibilities and achievements">
        <ListEditor
          name="responsibilities"
          label="Detailed responsibilities"
          initial={initial.responsibilities}
          multiline
          placeholder="What did you do?"
          error={e.responsibilities}
        />
        <ListEditor
          name="achievements"
          label="Achievements"
          initial={initial.achievements}
          multiline
          placeholder="Measurable result or recognition"
          error={e.achievements}
        />
        <TagInput name="technologies" label="Technologies used" initial={initial.technologies} error={e.technologies} />
      </FormCard>

      <FormActions pending={pending} isNew={!initial.id} status={initial.status} cancelHref="/admin/experience" />
    </form>
  );
}
