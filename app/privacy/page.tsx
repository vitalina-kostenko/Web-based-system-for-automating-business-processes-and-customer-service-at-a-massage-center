import { PrivacyPageComponent } from "@/modules/privacy";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Політика конфіденційності") };
}
export default PrivacyPageComponent;
