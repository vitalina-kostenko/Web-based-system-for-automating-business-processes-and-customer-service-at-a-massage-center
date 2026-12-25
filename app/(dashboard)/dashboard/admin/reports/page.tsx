import type { FC } from "react";
import { AdminReportsModule } from "@/modules/admin-reports";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminReportsModule filters={readFilters(await searchParams)} />;
};

export default Page;
