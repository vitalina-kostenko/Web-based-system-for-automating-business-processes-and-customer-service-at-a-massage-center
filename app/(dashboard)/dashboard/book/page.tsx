import { BookPageComponent } from "@/modules/book";

// interface
interface IProps {
  searchParams: Promise<{ service?: string; date?: string; master?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { service, date, master } = await searchParams;
  return <BookPageComponent serviceId={service} date={date} masterId={master} />;
}
