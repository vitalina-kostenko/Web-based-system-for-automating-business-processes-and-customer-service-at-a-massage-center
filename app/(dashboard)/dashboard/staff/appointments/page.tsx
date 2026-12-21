import type { FC } from "react";
import { AppointmentsModule } from "@/modules/appointments";

// interface
interface IProps {
  searchParams: Promise<{ tab?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { tab } = await searchParams;

  return <AppointmentsModule scope="master" tab={tab} />;
};

export default Page;
