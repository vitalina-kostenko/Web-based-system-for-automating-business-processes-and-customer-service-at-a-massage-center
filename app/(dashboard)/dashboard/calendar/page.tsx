import { CalendarPage } from "@/views/calendar.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await searchParams;
  return <CalendarPage month={month} />;
}
