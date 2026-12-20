import { PayPageComponent } from "@/modules/pay";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
export default async function Page({ params }: IProps) {
  const { id } = await params;
  return <PayPageComponent id={id} />;
}
