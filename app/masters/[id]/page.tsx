import { MasterPublicPage } from "@/modules/masters-directory";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MasterPublicPage id={id} />;
}
