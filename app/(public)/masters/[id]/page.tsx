import type { FC } from "react";
import { MasterDetailsModule } from "@/modules/master-details";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <MasterDetailsModule id={id} />;
};

export default Page;
