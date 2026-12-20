import { AppointmentsPageComponent } from "@/modules/appointments";

// interface
interface IProps {
  searchParams: Promise<{ tab?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { tab } = await searchParams;
  return <AppointmentsPageComponent scope="master" tab={tab} />;
}
