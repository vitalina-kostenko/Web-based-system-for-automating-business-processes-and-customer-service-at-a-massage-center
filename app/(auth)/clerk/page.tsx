import { SignIn } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { SITE_CONFIG } from "@/shared/constants/site.constants";

// page
export default function Page() {
  if (!SITE_CONFIG.isClerkEnabled) notFound();
  return <SignIn routing="hash" forceRedirectUrl="/dashboard" />;
}
