import { SignIn } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { siteConfig } from "@/shared/constants/site.constants";

export default function Page() {
  if (!siteConfig.isClerkEnabled) notFound();
  return <SignIn routing="hash" forceRedirectUrl="/dashboard" />;
}
