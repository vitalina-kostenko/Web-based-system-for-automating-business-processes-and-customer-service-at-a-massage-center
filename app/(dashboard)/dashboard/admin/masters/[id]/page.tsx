import { AdminMasterProfilePage } from "@/views/master-profile-edit.page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminMasterProfilePage id={id} />;
}
