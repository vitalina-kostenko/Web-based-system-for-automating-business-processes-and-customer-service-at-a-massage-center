import { AdminCalendarPageComponent } from "@/modules/admin-calendar";

// interface
interface IProps {
  searchParams: Promise<{ date?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { date } = await searchParams;
  return <AdminCalendarPageComponent date={date} />;
}
