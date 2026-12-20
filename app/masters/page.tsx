import { MastersDirectoryPage } from "@/modules/masters-directory";
import { getT } from "@/shared/i18n/get-t.server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Майстри") };
}
export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string; focus?: string; page?: string }> }) {
  return <MastersDirectoryPage {...await searchParams} />;
}
