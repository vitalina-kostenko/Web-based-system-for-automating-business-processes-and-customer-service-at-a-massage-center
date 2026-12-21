import type { FC } from "react";
import { ShopModule } from "@/modules/shop";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("Shop") };
}

// interface
interface IProps {
  searchParams: Promise<{ category?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <ShopModule {...await searchParams} />;
};

export default Page;
