import type { FC } from "react";
import { AdminAuditModule } from "@/modules/admin-audit";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Activity log");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminAuditModule filters={readFilters(await searchParams)} />;
};

export default Page;
