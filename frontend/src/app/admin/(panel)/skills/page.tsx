import { asc } from "drizzle-orm";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { skillCategories, skills } from "@/server/db/schema";
import { RowControls } from "@/components/admin/RowControls";
import { PageHeader } from "@/components/admin/ui";
import { CategoryForm, SkillForm } from "./SkillForms";

export default async function SkillsPage() {
  await requireAdmin();
  const [cats, allSkills] = await Promise.all([
    db.select().from(skillCategories).orderBy(asc(skillCategories.sortOrder), asc(skillCategories.id)),
    db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
  ]);

  return (
    <>
      <PageHeader
        title="Skills"
        description="Categories and skills shown on the public site. Disabled items are hidden but kept."
      />
      <div className="space-y-6">
        {cats.map((c, ci) => {
          const list = allSkills.filter((s) => s.categoryId === c.id);
          return (
            <section key={c.id} className={`glass rounded-2xl p-5 ${c.enabled ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <CategoryForm category={{ id: c.id, name: c.name }} />
                <RowControls
                  entity="skill_categories"
                  id={c.id}
                  label={c.name}
                  enabled={c.enabled}
                  first={ci === 0}
                  last={ci === cats.length - 1}
                />
              </div>
              <ul className="mt-4 divide-y divide-white/5 border-t border-white/5">
                {list.map((s, si) => (
                  <li key={s.id} className={`flex flex-wrap items-start justify-between gap-3 py-3 ${s.enabled ? "" : "opacity-50"}`}>
                    <SkillForm
                      categoryId={c.id}
                      skill={{ id: s.id, name: s.name, iconKey: s.iconKey, iconUrl: s.iconUrl }}
                    />
                    <RowControls
                      entity="skills"
                      id={s.id}
                      label={s.name}
                      enabled={s.enabled}
                      first={si === 0}
                      last={si === list.length - 1}
                    />
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-white/5 pt-4">
                <SkillForm categoryId={c.id} />
              </div>
            </section>
          );
        })}
        <section className="glass rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-medium text-muted">New category</h2>
          <CategoryForm />
        </section>
      </div>
    </>
  );
}
