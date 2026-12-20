import { MasterProfileEditPage } from "@/modules/master-profile-edit";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MasterProfileEditPage variant="admin" id={id} />;
}
