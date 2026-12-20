import { AdminMastersPage } from "@/modules/admin-masters";

export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string; master?: string }> }) {
  const { city, master } = await searchParams;
  return <AdminMastersPage city={city} master={master} />;
}
