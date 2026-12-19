import { AdminMastersPage } from "@/modules/admin-masters";

export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  const { city } = await searchParams;
  return <AdminMastersPage city={city} />;
}
