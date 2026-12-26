import { PrivacyModule } from "@/modules/privacy";
import { publicMeta } from "@/shared/services/seo/page-meta.server";

export const generateMetadata = () =>
  publicMeta((t) => ({
    path: "/privacy",
    title: t("Privacy policy"),
    description: t("What data Calma keeps, why it is needed, how it is protected, and how to download or delete your account."),
  }));

export default PrivacyModule;
