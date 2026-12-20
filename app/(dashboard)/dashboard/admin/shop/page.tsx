import { AdminShopPageComponent } from "@/modules/admin-shop";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Магазин і партнери") };
}
export default AdminShopPageComponent;
