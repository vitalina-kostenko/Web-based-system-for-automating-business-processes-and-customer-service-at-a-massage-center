import { AdminMastersPageComponent } from "@/modules/admin-masters";

// interface
interface IProps {
  searchParams: Promise<{ city?: string; master?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { city, master } = await searchParams;
  return <AdminMastersPageComponent city={city} master={master} />;
}
