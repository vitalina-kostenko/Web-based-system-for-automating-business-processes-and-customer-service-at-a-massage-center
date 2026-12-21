import type { FC } from "react";
import { OnboardingModule } from "@/modules/onboarding";

// interface
interface IProps {
  searchParams: Promise<{ edit?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { edit } = await searchParams;

  return <OnboardingModule edit={edit === "1"} />;
};

export default Page;
