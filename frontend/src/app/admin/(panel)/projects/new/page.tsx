import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { EMPTY_PROJECT, ProjectForm } from "../ProjectForm";

export default async function NewProjectPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="New project" description="Save as a draft first, preview it, then publish when it's ready." />
      <ProjectForm initial={EMPTY_PROJECT} />
    </>
  );
}
