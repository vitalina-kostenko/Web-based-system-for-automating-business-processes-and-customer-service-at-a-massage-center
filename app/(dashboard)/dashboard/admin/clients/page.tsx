import type { FC } from "react";
import { AdminClientsModule } from "@/modules/admin-clients";

// interface
interface IProps {
  searchParams: Promise<{ wallet?: string | string[] }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { wallet } = await searchParams;

  return <AdminClientsModule walletSearch={typeof wallet === "string" ? wallet : undefined} />;
};

export default Page;
