import { AppointmentsPage } from "@/modules/appointments";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <AppointmentsPage scope="master" tab={tab} />;
}
