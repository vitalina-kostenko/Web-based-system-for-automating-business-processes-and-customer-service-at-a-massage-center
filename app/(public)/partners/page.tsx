import { PartnersModule } from "@/modules/partners";
import { publicMeta } from "@/shared/services/seo/page-meta.server";

export const dynamic = "force-dynamic";

export const generateMetadata = () =>
  publicMeta((t) => ({
    path: "/partners",
    title: t("Partners and what we use"),
    description: t("Every oil, candle and accessory used in massage sessions at Calma: ingredients, purpose, prices and partners."),
  }));

export default PartnersModule;
