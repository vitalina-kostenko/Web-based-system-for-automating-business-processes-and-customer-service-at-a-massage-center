import { SignIn } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { SITE_CONFIG } from "@/shared/constants/site.constants";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Sign in");

// page
const Page = () => {
  if (!SITE_CONFIG.isClerkEnabled) notFound();

  return <SignIn routing="hash" forceRedirectUrl="/dashboard" />;
};

export default Page;
