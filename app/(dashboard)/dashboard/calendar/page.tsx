import { CalendarPageComponent } from "@/modules/calendar";

// interface
interface IProps {
  searchParams: Promise<{ month?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { month } = await searchParams;
  return <CalendarPageComponent month={month} />;
}
