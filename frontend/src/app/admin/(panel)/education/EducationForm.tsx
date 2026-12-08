"use client";

import { useAdminForm } from "@/components/admin/useAdminForm";
import { Field, FormActions, FormCard, FormMessage, inputCls } from "@/components/admin/ui";
import { saveEducation } from "./actions";

export type EducationFormData = {
  id?: string;
  status: "draft" | "published";
  institution: string;
  degree: string;
  specialization: string;
  score: string;
  startYear: string;
  endYear: string;
  description: string;
  sortOrder: string;
};

export const EMPTY_EDUCATION: EducationFormData = {
  status: "draft",
  institution: "",
  degree: "",
  specialization: "",
  score: "",
  startYear: "",
  endYear: "",
  description: "",
  sortOrder: "",
};

export function EducationForm({ initial }: { initial: EducationFormData }) {
  const { state, pending, onSubmit } = useAdminForm(saveEducation);
  const e = state.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage state={state} />
      <FormCard title="Education">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Institution *" error={e.institution}>
            <input className={inputCls} name="institution" defaultValue={initial.institution} required maxLength={200} />
          </Field>
          <Field label="Degree *" error={e.degree}>
            <input className={inputCls} name="degree" defaultValue={initial.degree} required maxLength={160} />
          </Field>
          <Field label="Specialization" error={e.specialization}>
            <input className={inputCls} name="specialization" defaultValue={initial.specialization} maxLength={160} />
          </Field>
          <Field label="Score (CGPA / %)" error={e.score}>
            <input className={inputCls} name="score" defaultValue={initial.score} maxLength={60} />
          </Field>
          <Field label="Start year" error={e.startYear}>
            <input className={inputCls} name="startYear" inputMode="numeric" defaultValue={initial.startYear} maxLength={4} />
          </Field>
          <Field label="End year" error={e.endYear}>
            <input className={inputCls} name="endYear" inputMode="numeric" defaultValue={initial.endYear} maxLength={4} />
          </Field>
          <Field label="Display order" error={e.sortOrder} hint="Blank keeps the current position.">
            <input className={inputCls} name="sortOrder" type="number" defaultValue={initial.sortOrder} />
          </Field>
        </div>
        <Field label="Description" error={e.description}>
          <textarea className={inputCls} name="description" rows={4} defaultValue={initial.description} maxLength={3000} />
        </Field>
      </FormCard>
      <FormActions pending={pending} isNew={!initial.id} status={initial.status} cancelHref="/admin/education" />
    </form>
  );
}
