import { MastersDirectoryPage } from "@/modules/masters-directory";

export const dynamic = "force-dynamic";

export const metadata = { title: "Майстри" };
export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string; focus?: string; page?: string }> }) {
  return <MastersDirectoryPage {...await searchParams} />;
}
