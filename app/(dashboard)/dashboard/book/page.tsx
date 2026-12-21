import type { FC } from "react";
import { BookModule } from "@/modules/book";

// interface
interface IProps {
  searchParams: Promise<{ service?: string; date?: string; master?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { service, date, master } = await searchParams;

  return <BookModule serviceId={service} date={date} masterId={master} />;
};

export default Page;
