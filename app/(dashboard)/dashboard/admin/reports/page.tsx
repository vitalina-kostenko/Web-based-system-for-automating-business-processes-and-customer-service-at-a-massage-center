import type { FC } from "react";
import { AdminReportsModule } from "@/modules/admin-reports";

// interface
interface IProps {
  searchParams: Promise<{ month?: string | string[] }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { month } = await searchParams;

  return <AdminReportsModule month={typeof month === "string" ? month : undefined} />;
};

export default Page;
