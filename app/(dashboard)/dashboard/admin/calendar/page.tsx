import type { FC } from "react";
import { AdminCalendarModule } from "@/modules/admin-calendar";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminCalendarModule filters={readFilters(await searchParams)} />;
};

export default Page;
