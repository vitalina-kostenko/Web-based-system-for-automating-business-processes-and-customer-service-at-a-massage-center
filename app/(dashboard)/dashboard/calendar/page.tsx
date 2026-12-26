import type { FC } from "react";
import { CalendarModule } from "@/modules/calendar";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Calendar");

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
