import type { FC } from "react";
import { AdminPromosModule } from "@/modules/admin-promos";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Promo codes");

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminPromosModule filters={readFilters(await searchParams)} />;
};

export default Page;
