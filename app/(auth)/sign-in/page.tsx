import { AuthModule } from "@/modules/auth";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Sign in");

// page
const Page = () => {
  return <AuthModule variant="sign-in" />;
};

export default Page;
