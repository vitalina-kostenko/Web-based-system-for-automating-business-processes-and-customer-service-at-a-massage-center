import { BookPage } from "@/views/book.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string; date?: string }> }) {
  const { service, date } = await searchParams;
  return <BookPage serviceId={service} date={date} />;
}
