import { MasterProfileEditPageComponent } from "@/modules/master-profile-edit";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
export default async function Page({ params }: IProps) {
  const { id } = await params;
  return <MasterProfileEditPageComponent variant="admin" id={id} />;
}
