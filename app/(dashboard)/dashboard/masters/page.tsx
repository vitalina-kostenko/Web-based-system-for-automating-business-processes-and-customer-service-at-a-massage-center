import { MastersDirectoryPage } from "@/modules/masters-directory";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Усі майстри") };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string; focus?: string; page?: string }> }) {
  await requireUser();
  return <MastersDirectoryPage {...await searchParams} embedded />;
}
