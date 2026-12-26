import type { FC } from "react";
import { AdminCalendarModule } from "@/modules/admin-calendar";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Calendar");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminCalendarModule filters={readFilters(await searchParams)} />;
};

export default Page;
