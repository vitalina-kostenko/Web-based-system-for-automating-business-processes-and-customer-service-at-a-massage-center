import type { FC } from "react";
import { MastersDirectoryModule } from "@/modules/masters-directory";
import { listLocations } from "@/entities/location";
import { publicMeta } from "@/shared/services/seo/page-meta.server";

export const dynamic = "force-dynamic";

// interface
interface IProps {
  searchParams: Promise<{ city?: string; focus?: string; page?: string }>;
}

export async function generateMetadata({ searchParams }: IProps) {
  const [{ city, page }, locations] = await Promise.all([searchParams, listLocations()]);
  const location = locations.find((item) => item.id === city);
  const pageNo = Math.max(1, Math.floor(Number(page)) || 1);
  const params = new URLSearchParams();
  if (location) params.set("city", location.id);
  if (pageNo > 1) params.set("page", String(pageNo));
  const query = params.toString();

  return publicMeta((t) => {
    const title = location ? t("Massage masters: {city}", { city: t(location.city) }) : t("Massage masters");

    return {
      path: query ? `/masters?${query}` : "/masters",
      title: pageNo > 1 ? t("{title}, page {page}", { title, page: pageNo }) : title,
      description: t("Education, certificates, experience and reviews of massage masters. Choose by city or by what hurts and book a free time online."),
    };
  });
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { searchParams } = props;

  return <MastersDirectoryModule {...await searchParams} />;
};

export default Page;
