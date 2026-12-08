"use client";

import { Check, Plus } from "lucide-react";
import { useAdminForm } from "@/components/admin/useAdminForm";
import { btnGhost, inputCls } from "@/components/admin/ui";
import { SKILL_ICON_KEYS } from "@/lib/admin-options";
import { saveCategory, saveSkill } from "./actions";

export function CategoryForm({ category }: { category?: { id: string; name: string } }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveCategory, { resetOnSuccess: !category });
  return (
    <form ref={ref} onSubmit={onSubmit} className="flex min-w-0 flex-1 flex-wrap items-start gap-2">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="min-w-[12rem] flex-1">
        <input
          className={inputCls}
          name="name"
          defaultValue={category?.name}
          placeholder="Category name"
          aria-label={category ? `Name of category ${category.name}` : "New category name"}
          required
          maxLength={120}
        />
        {state.fieldErrors?.name && (
          <p role="alert" className="mt-1 text-xs text-red-300">
            {state.fieldErrors.name}
          </p>
        )}
      </div>
      <button className={btnGhost} disabled={pending}>
        {category ? (
          <>
            <Check size={14} /> Rename
          </>
        ) : (
          <>
            <Plus size={14} /> Add category
          </>
        )}
      </button>
    </form>
  );
}

export function SkillForm({
  categoryId,
  skill,
}: {
  categoryId: string;
  skill?: { id: string; name: string; iconKey: string | null; iconUrl: string | null };
}) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveSkill, { resetOnSuccess: !skill });
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="flex min-w-0 flex-1 flex-wrap items-start gap-2">
      <input type="hidden" name="categoryId" value={categoryId} />
      {skill && <input type="hidden" name="id" value={skill.id} />}
      <div className="min-w-[9rem] flex-1">
        <input
          className={inputCls}
          name="name"
          defaultValue={skill?.name}
          placeholder="Skill name"
          aria-label={skill ? `Name of skill ${skill.name}` : "New skill name"}
          required
          maxLength={80}
        />
        {e.name && (
          <p role="alert" className="mt-1 text-xs text-red-300">
            {e.name}
          </p>
        )}
      </div>
      <select
        className={`${inputCls} !w-auto`}
        name="iconKey"
        defaultValue={skill?.iconKey ?? ""}
        aria-label="Icon"
      >
        <option value="" className="bg-surface">
          No icon
        </option>
        {SKILL_ICON_KEYS.map((k) => (
          <option key={k} value={k} className="bg-surface">
            {k}
          </option>
        ))}
      </select>
      <div className="min-w-[10rem] flex-1">
        <input
          className={inputCls}
          name="iconUrl"
          type="url"
          defaultValue={skill?.iconUrl ?? ""}
          placeholder="Custom icon URL (optional)"
          aria-label="Custom icon URL"
          maxLength={2048}
        />
        {e.iconUrl && (
          <p role="alert" className="mt-1 text-xs text-red-300">
            {e.iconUrl}
          </p>
        )}
      </div>
      <button className={btnGhost} disabled={pending} aria-label={skill ? `Save ${skill.name}` : "Add skill"}>
        {skill ? <Check size={14} /> : <Plus size={14} />}
        {skill ? "Save" : "Add"}
      </button>
      {state.error && !state.fieldErrors && (
        <p role="alert" className="basis-full text-xs text-red-300">
          {state.error}
        </p>
      )}
    </form>
  );
}
