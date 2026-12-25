import type { FC } from "react";
import { AdminClientsModule } from "@/modules/admin-clients";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminClientsModule filters={readFilters(await searchParams)} />;
};

export default Page;
