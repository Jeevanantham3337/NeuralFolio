import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { EMPTY_EXPERIENCE, ExperienceForm } from "../ExperienceForm";

export default async function NewExperiencePage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Add experience" />
      <ExperienceForm initial={EMPTY_EXPERIENCE} />
    </>
  );
}
