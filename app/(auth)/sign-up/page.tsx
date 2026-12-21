import type { FC } from "react";
import { AuthModule } from "@/modules/auth";

// interface
interface IProps {
  searchParams: Promise<{ invite?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { invite } = await searchParams;

  return <AuthModule variant="sign-up" inviteToken={invite} />;
};

export default Page;
