import type { FC } from "react";
import { AdminCalendarModule } from "@/modules/admin-calendar";

// interface
interface IProps {
  searchParams: Promise<{ date?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { date } = await searchParams;

  return <AdminCalendarModule date={date} />;
};

export default Page;
