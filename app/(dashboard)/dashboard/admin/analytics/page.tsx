import type { FC } from "react";
import { AdminAnalyticsModule } from "@/modules/admin-analytics";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Analytics");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminAnalyticsModule filters={readFilters(await searchParams)} />;
};

export default Page;
