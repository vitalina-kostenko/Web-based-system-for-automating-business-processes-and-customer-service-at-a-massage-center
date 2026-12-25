import type { FC } from "react";
import { getMasterById } from "@/entities/master";
import { getT } from "@/shared/i18n/get-t.server";
import { MasterDetailsModule } from "@/modules/master-details";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: IProps) {
  const [{ id }, t] = await Promise.all([params, getT()]);
  const master = await getMasterById(id);

  return { title: master?.active ? t(master.name) : t("Masters") };
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <MasterDetailsModule id={id} />;
};

export default Page;
