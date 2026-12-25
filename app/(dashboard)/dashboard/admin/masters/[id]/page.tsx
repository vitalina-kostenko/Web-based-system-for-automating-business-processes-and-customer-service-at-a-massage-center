import type { FC } from "react";
import { MasterProfileEditModule } from "@/modules/master-profile-edit";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Master profile");

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <MasterProfileEditModule variant="admin" id={id} />;
};

export default Page;
