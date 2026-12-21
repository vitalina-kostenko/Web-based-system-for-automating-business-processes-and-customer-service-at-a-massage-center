import type { FC } from "react";
import { AdminMastersModule } from "@/modules/admin-masters";

// interface
interface IProps {
  searchParams: Promise<{ city?: string; master?: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;
  const { city, master } = await searchParams;

  return <AdminMastersModule city={city} master={master} />;
};

export default Page;
