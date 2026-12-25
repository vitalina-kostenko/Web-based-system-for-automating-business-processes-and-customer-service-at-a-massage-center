import type { FC } from "react";
import { AuthModule } from "@/modules/auth";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Creating an account");

// interface
interface IProps {
  searchParams: Promise<{ invite?: string; ref?: string | string[] }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { invite, ref } = await searchParams;

  return <AuthModule variant="sign-up" inviteToken={invite} referralCode={typeof ref === "string" ? ref : undefined} />;
};

export default Page;
