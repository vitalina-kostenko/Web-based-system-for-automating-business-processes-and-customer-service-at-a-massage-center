import { MastersDirectoryPageComponent } from "@/modules/masters-directory";
import { getT } from "@/shared/i18n/get-t.server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Майстри") };
}
// interface
interface IProps {
  searchParams: Promise<{ city?: string; focus?: string; page?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  return <MastersDirectoryPageComponent {...await searchParams} />;
}
