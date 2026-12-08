import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { PageHeader } from "@/components/admin/ui";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { education } from "@/server/db/schema";
import { EducationForm } from "../EducationForm";

export default async function EditEducationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [r] = await db.select().from(education).where(eq(education.id, id)).limit(1);
  if (!r) notFound();
  return (
    <>
      <PageHeader title="Edit education" description={r.degree} />
      <EducationForm
        initial={{
          id: r.id,
          status: r.status,
          institution: r.institution,
          degree: r.degree,
          specialization: r.specialization ?? "",
          score: r.score ?? "",
          startYear: r.startYear?.toString() ?? "",
          endYear: r.endYear?.toString() ?? "",
          description: r.description,
          sortOrder: String(r.sortOrder),
        }}
      />
    </>
  );
}
