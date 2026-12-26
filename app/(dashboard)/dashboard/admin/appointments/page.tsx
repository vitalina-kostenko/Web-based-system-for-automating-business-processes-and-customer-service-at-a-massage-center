import type { FC } from "react";
import { AppointmentsModule } from "@/modules/appointments";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("All bookings");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const filters = readFilters(await searchParams);

  return <AppointmentsModule scope="all" tab={filters.tab} filters={filters} />;
};

export default Page;
