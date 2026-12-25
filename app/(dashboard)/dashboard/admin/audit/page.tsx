import type { FC } from "react";
import { AdminAuditModule } from "@/modules/admin-audit";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminAuditModule filters={readFilters(await searchParams)} />;
};

export default Page;
