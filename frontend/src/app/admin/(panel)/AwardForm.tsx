"use client";

import { useAdminForm } from "@/components/admin/useAdminForm";
import { UrlField } from "@/components/admin/UrlField";
import { Field, FormActions, FormCard, FormMessage, inputCls } from "@/components/admin/ui";
import { saveAchievement, saveCertification } from "./awards-actions";

export type AwardFormData = {
  id?: string;
  status: "draft" | "published";
  title: string;
  organization: string;
  date: string;
  description: string;
  fileUrl: string;
  credentialUrl: string;
  sortOrder: string;
};

export const EMPTY_AWARD: AwardFormData = {
  status: "draft",
  title: "",
  organization: "",
  date: "",
  description: "",
  fileUrl: "",
  credentialUrl: "",
  sortOrder: "",
};

export function AwardForm({
  kind,
  initial,
}: {
  kind: "achievements" | "certifications";
  initial: AwardFormData;
}) {
  const isAchievement = kind === "achievements";
  const { state, pending, onSubmit } = useAdminForm(isAchievement ? saveAchievement : saveCertification);
  const e = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage state={state} />
      <FormCard title={isAchievement ? "Achievement" : "Certification"}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={isAchievement ? "Award title *" : "Certification title *"} error={e.title}>
            <input className={inputCls} name="title" defaultValue={initial.title} required maxLength={200} />
          </Field>
          <Field label="Issuing organization" error={e.organization}>
            <input className={inputCls} name="organization" defaultValue={initial.organization} maxLength={200} />
          </Field>
          <Field label="Date" error={e.date}>
            <input className={inputCls} name="date" type="date" defaultValue={initial.date} />
          </Field>
          <Field label="Display order" error={e.sortOrder} hint="Lower numbers come first. Blank keeps the current position.">
            <input className={inputCls} name="sortOrder" type="number" defaultValue={initial.sortOrder} />
          </Field>
        </div>
        <Field label="Description" error={e.description}>
          <textarea className={inputCls} name="description" rows={4} defaultValue={initial.description} maxLength={3000} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Certificate image or PDF URL" error={e.fileUrl} hint="Upload arrives with storage in Phase 5.">
            <UrlField name="fileUrl" defaultValue={initial.fileUrl} kind="document" />
          </Field>
          <Field label="Credential URL" error={e.credentialUrl}>
            <input className={inputCls} name="credentialUrl" type="url" defaultValue={initial.credentialUrl} maxLength={2048} />
          </Field>
        </div>
      </FormCard>
      <FormActions pending={pending} isNew={!initial.id} status={initial.status} cancelHref={`/admin/${kind}`} />
    </form>
  );
}
