import { RemindersPageComponent } from "@/modules/reminders";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Нагадування й автозапис") };
}
export default RemindersPageComponent;
