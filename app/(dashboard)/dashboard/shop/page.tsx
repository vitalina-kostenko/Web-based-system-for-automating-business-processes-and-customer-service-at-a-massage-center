import { ShopPageComponent } from "@/modules/shop";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Магазин") };
}
// interface
interface IProps {
  searchParams: Promise<{ category?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  return <ShopPageComponent {...await searchParams} />;
}
