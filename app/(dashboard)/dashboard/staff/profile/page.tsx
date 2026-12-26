import { MasterProfileEditModule } from "@/modules/master-profile-edit";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("My master profile");

// page
const Page = () => {
  return <MasterProfileEditModule variant="own" />;
};

export default Page;
