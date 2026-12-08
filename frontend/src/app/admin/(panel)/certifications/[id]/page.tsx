import { AwardEditPage } from "../../AwardsPages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AwardEditPage kind="certifications" id={id} />;
}
