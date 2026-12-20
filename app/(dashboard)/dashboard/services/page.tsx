import { ServicesCatalogPage } from "@/modules/services-catalog";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Усі масажі") };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  return <ServicesCatalogPage openId={open} />;
}
