import type { FC } from "react";
import { AdminServicesModule } from "@/modules/admin-services";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminServicesModule filters={readFilters(await searchParams)} />;
};

export default Page;
