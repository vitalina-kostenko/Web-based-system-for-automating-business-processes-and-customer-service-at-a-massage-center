import type { FC } from "react";
import { AdminTeamModule } from "@/modules/admin-team";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Team");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminTeamModule filters={readFilters(await searchParams)} />;
};

export default Page;
