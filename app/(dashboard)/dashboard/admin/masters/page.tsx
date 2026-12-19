import { AdminMastersPage } from "@/views/admin-masters.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  const { city } = await searchParams;
  return <AdminMastersPage city={city} />;
}
