import type { FC } from "react";
import { AdminShopModule } from "@/modules/admin-shop";
import { getT } from "@/shared/i18n/get-t.server";
import { readFilters, type SearchParams } from "@/shared/utils/filters.util";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("Shop and partners") };
}

// interface
interface IProps { searchParams: Promise<SearchParams> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <AdminShopModule filters={readFilters(await searchParams)} />;
};

export default Page;
