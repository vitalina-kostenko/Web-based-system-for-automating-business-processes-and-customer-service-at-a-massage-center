import type { FC } from "react";
import { AppointmentsModule } from "@/modules/appointments";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("My bookings");

// interface
interface IProps {
  searchParams: Promise<{ tab?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { tab } = await searchParams;

  return <AppointmentsModule scope="mine" tab={tab} />;
};

export default Page;
