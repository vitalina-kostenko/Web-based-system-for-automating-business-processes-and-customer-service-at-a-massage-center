import { PartnersModule } from "@/modules/partners";
import { getT } from "@/shared/i18n/get-t.server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("Partners and what we use") };
}

export default PartnersModule;
