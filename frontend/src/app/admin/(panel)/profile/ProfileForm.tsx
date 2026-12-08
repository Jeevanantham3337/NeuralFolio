"use client";

import { TagInput } from "@/components/admin/TagInput";
import { UrlField } from "@/components/admin/UrlField";
import { useAdminForm } from "@/components/admin/useAdminForm";
import { Field, FormCard, FormMessage, btnPrimary, inputCls } from "@/components/admin/ui";
import { saveProfile } from "./actions";

export type ProfileFormData = {
  fullName: string;
  title: string;
  description: string;
  heroHeadline: string;
  heroSubtitle: string;
  profileImageUrl: string;
  resumeUrl: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  aboutIntro: string;
  aboutBio: string;
  interests: string[];
};

export function ProfileForm({ initial }: { initial: ProfileFormData }) {
  const { state, pending, onSubmit } = useAdminForm(saveProfile);
  const e = state.fieldErrors ?? {};
  const text = (name: keyof ProfileFormData, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label} error={e[name]}>
      <input className={inputCls} name={name} defaultValue={initial[name] as string} {...props} />
    </Field>
  );
  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <FormMessage state={state} />
      <FormCard title="Identity & hero">
        <div className="grid gap-5 sm:grid-cols-2">
          {text("fullName", "Full name *", { required: true, maxLength: 120 })}
          {text("title", "Professional title *", { required: true, maxLength: 160 })}
          {text("heroHeadline", "Hero headline *", { required: true, maxLength: 200 })}
          {text("email", "Public email *", { required: true, type: "email", maxLength: 254 })}
        </div>
        <Field label="Hero subtitle" error={e.heroSubtitle}>
          <textarea className={inputCls} name="heroSubtitle" rows={2} defaultValue={initial.heroSubtitle} maxLength={400} />
        </Field>
        <Field label="Short description (SEO / meta)" error={e.description}>
          <textarea className={inputCls} name="description" rows={3} defaultValue={initial.description} maxLength={2000} />
        </Field>
      </FormCard>
      <FormCard title="Links & files">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Profile image" error={e.profileImageUrl}>
            <UrlField name="profileImageUrl" defaultValue={initial.profileImageUrl} kind="image" />
          </Field>
          <Field label="Resume (PDF or URL)" error={e.resumeUrl}>
            <UrlField name="resumeUrl" defaultValue={initial.resumeUrl} kind="document" />
          </Field>
          {text("linkedinUrl", "LinkedIn URL", { type: "url", maxLength: 2048 })}
          {text("githubUrl", "GitHub URL", { type: "url", maxLength: 2048 })}
        </div>
      </FormCard>
      <FormCard title="About page">
        <Field label="Intro" error={e.aboutIntro}>
          <textarea className={inputCls} name="aboutIntro" rows={3} defaultValue={initial.aboutIntro} maxLength={2000} />
        </Field>
        <Field label="Biography" error={e.aboutBio}>
          <textarea className={inputCls} name="aboutBio" rows={8} defaultValue={initial.aboutBio} maxLength={8000} />
        </Field>
        <TagInput name="interests" label="Interests" initial={initial.interests} error={e.interests} />
      </FormCard>
      <div>
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
