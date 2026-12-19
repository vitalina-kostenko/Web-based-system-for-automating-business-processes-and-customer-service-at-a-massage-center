import { MastersDirectoryPage } from "@/views/masters-directory.page";

export const metadata = { title: "Майстри" };
export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string; focus?: string; page?: string }> }) {
  return <MastersDirectoryPage {...await searchParams} />;
}
