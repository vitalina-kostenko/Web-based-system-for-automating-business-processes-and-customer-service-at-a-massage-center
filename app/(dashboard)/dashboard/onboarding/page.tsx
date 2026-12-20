import { OnboardingPageComponent } from "@/modules/onboarding";

// interface
interface IProps {
  searchParams: Promise<{ edit?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { edit } = await searchParams;
  return <OnboardingPageComponent edit={edit === "1"} />;
}
