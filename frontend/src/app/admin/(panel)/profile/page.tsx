import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/admin/ui";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { profile } from "@/server/db/schema";
import { ProfileForm, type ProfileFormData } from "./ProfileForm";

export default async function ProfilePage() {
  await requireAdmin();
  const [r] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
  const initial: ProfileFormData = {
    fullName: r?.fullName ?? "",
    title: r?.title ?? "",
    description: r?.description ?? "",
    heroHeadline: r?.heroHeadline ?? "",
    heroSubtitle: r?.heroSubtitle ?? "",
    profileImageUrl: r?.profileImageUrl ?? "",
    resumeUrl: r?.resumeUrl ?? "",
    email: r?.email ?? "",
    linkedinUrl: r?.linkedinUrl ?? "",
    githubUrl: r?.githubUrl ?? "",
    aboutIntro: r?.aboutIntro ?? "",
    aboutBio: r?.aboutBio ?? "",
    interests: r?.interests ?? [],
  };
  return (
    <>
      <PageHeader title="Profile & About" description="Powers the hero, about section and contact links." />
      <ProfileForm initial={initial} />
    </>
  );
}
