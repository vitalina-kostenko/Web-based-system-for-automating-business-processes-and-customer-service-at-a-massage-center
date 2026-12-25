import { AuthModule } from "@/modules/auth";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Password recovery");

// page
const Page = () => {
  return <AuthModule variant="forgot-password" />;
};

export default Page;
