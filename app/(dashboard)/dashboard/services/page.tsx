import type { FC } from "react";
import { ServicesCatalogModule } from "@/modules/services-catalog";
import { getT } from "@/shared/i18n/get-t.server";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("All massages") };
}

// interface
interface IProps {
  searchParams: Promise<{ open?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { open } = await searchParams;

  return <ServicesCatalogModule openId={open} />;
};

export default Page;
