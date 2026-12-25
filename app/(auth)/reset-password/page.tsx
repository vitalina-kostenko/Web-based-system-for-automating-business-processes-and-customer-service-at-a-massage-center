import type { FC } from "react";
import { AuthModule } from "@/modules/auth";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("New password");

// interface
interface IProps {
  searchParams: Promise<{ token?: string; error?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { token, error } = await searchParams;

  return <AuthModule variant="reset-password" token={token} error={error} />;
};

export default Page;
