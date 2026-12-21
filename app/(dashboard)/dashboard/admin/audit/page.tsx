import type { FC } from "react";
import { AdminAuditModule } from "@/modules/admin-audit";

// interface
interface IProps {
  searchParams: Promise<{ action?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { action } = await searchParams;

  return <AdminAuditModule action={action} />;
};

export default Page;
