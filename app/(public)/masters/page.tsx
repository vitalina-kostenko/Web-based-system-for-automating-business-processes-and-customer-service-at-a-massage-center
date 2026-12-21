import type { FC } from "react";
import { MastersDirectoryModule } from "@/modules/masters-directory";
import { getT } from "@/shared/i18n/get-t.server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("Masters") };
}

// interface
interface IProps {
  searchParams: Promise<{ city?: string; focus?: string; page?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <MastersDirectoryModule {...await searchParams} />;
};

export default Page;
