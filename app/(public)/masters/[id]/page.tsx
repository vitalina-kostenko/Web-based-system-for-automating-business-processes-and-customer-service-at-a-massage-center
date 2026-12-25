import type { FC } from "react";
import { getMasterById } from "@/entities/master";
import { titled } from "@/shared/i18n/page-title.server";
import { publicMeta } from "@/shared/services/seo/page-meta.server";
import { MasterDetailsModule } from "@/modules/master-details";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: IProps) {
  const { id } = await params;
  const master = await getMasterById(id);
  if (!master?.active) return titled("Masters")();

  return publicMeta((t) => ({
    path: `/masters/${id}`,
    title: `${t(master.name)} - ${t(master.specialty)}`,
    description: t("{name}, {specialty}. Education, certificates, reviews, prices and the nearest free days for online booking.", { name: t(master.name), specialty: t(master.specialty) }),
  }));
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <MasterDetailsModule id={id} />;
};

export default Page;
