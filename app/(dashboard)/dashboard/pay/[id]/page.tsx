import type { FC } from "react";
import { PayModule } from "@/modules/pay";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Payment");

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
