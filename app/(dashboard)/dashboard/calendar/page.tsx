import type { FC } from "react";
import { CalendarModule } from "@/modules/calendar";

// interface
interface IProps {
  searchParams: Promise<{ month?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { month } = await searchParams;

  return <CalendarModule month={month} />;
};

export default Page;
