import { AuthModule } from "@/modules/auth";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Sign-in confirmation");

// page
const Page = () => {
  return <AuthModule variant="two-factor" />;
};

export default Page;
