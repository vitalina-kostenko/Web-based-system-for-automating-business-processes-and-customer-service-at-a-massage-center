import { PayPage } from "@/views/pay.page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PayPage id={id} />;
}
