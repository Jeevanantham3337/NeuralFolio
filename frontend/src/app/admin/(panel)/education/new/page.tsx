import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { EducationForm, EMPTY_EDUCATION } from "../EducationForm";

export default async function NewEducationPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Add education" />
      <EducationForm initial={EMPTY_EDUCATION} />
    </>
  );
}
