import type { FC } from "react";
import { MastersDirectoryModule } from "@/modules/masters-directory";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();

  return { title: t("All masters") };
}

// interface
interface IProps {
  searchParams: Promise<{ city?: string; focus?: string; page?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  await requireUser();

  return <MastersDirectoryModule {...await searchParams} embedded />;
};

export default Page;
