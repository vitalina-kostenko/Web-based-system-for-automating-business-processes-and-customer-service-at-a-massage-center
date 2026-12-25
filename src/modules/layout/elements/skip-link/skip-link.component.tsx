import { getT } from "@/shared/i18n/get-t.server";

// component
const SkipLinkComponent = async () => {
  const t = await getT();

  // return
  return <a href="#content" className="skip-link btn-primary">{t("Skip to the content")}</a>;
};

export default SkipLinkComponent;
