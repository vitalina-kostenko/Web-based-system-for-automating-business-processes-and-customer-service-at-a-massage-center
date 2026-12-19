import { AdminMasterProfilePage } from "@/modules/master-profile-edit";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminMasterProfilePage id={id} />;
}
