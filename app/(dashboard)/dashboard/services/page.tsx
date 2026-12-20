import { ServicesCatalogPageComponent } from "@/modules/services-catalog";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Усі масажі") };
}

// interface
interface IProps {
  searchParams: Promise<{ open?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { open } = await searchParams;
  return <ServicesCatalogPageComponent openId={open} />;
}
