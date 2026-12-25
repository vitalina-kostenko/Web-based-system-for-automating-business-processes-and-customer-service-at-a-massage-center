import { LandingModule } from "@/modules/landing";
import { publicMeta } from "@/shared/services/seo/page-meta.server";

export const dynamic = "force-dynamic";

export const generateMetadata = () =>
  publicMeta((t) => ({
    path: "/",
    isHome: true,
    title: t("Calma - online massage booking"),
    description: t("Choose a massage, a master and a free time in a minute. Prices, contraindications, session packages and visit reminders in one place."),
  }));

export default LandingModule;
