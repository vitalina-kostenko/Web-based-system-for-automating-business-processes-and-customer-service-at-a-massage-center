import { ShopPage } from "@/modules/shop";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Магазин") };
}
export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  return <ShopPage {...await searchParams} />;
}
