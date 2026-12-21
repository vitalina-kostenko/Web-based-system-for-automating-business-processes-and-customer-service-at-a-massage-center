import { RemindersModule } from "@/modules/reminders";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("Reminders and auto-booking") };
}

export default RemindersModule;
