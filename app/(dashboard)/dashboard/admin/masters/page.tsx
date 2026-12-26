import type { FC } from "react";
import { AdminMastersModule } from "@/modules/admin-masters";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Schedule");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminMastersModule filters={readFilters(await searchParams)} />;
};

export default Page;
