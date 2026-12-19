import { BookPage } from "@/views/book.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string; date?: string; master?: string }> }) {
  const { service, date, master } = await searchParams;
  return <BookPage serviceId={service} date={date} masterId={master} />;
}
