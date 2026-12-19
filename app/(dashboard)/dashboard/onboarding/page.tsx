import { OnboardingPage } from "@/views/onboarding.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return <OnboardingPage edit={edit === "1"} />;
}
