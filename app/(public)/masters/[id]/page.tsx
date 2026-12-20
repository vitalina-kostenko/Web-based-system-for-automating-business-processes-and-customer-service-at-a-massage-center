import { MasterDetailsPageComponent } from "@/modules/master-details";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
export default async function Page({ params }: IProps) {
  const { id } = await params;
  return <MasterDetailsPageComponent id={id} />;
}
