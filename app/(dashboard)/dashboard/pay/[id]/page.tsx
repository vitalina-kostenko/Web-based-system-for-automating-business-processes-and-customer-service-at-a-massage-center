import type { FC } from "react";
import { PayModule } from "@/modules/pay";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <PayModule id={id} />;
};

export default Page;
