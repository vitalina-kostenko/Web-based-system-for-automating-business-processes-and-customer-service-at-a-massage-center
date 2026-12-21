import type { FC } from "react";
import { getServiceRatings } from "@/entities/review";
import { ServiceCatalogComponent } from "@/entities/service/ui/service-catalog";
import { listServices } from "@/entities/service";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { openId?: string }

// module
const ServicesCatalogModule: FC<Readonly<IProps>> = async (props) => {
  const { openId } = props;
  const t = await getT();
  await requireUser();
  const [services, ratings] = await Promise.all([listServices(), getServiceRatings()]);
  const rated = services.map((service) => ({ ...service, rating: ratings.get(service.id) }));

  // return
  return (
    <div className="w-full space-y-6">
      <div>
        <PageTitle>{t("All massages")}</PageTitle>
        <p className="text-sm text-muted">{t("Choose a treatment to see who it suits, its contraindications and how long it lasts.")}</p>
      </div>
      <ServiceCatalogComponent services={rated} embedded initialOpenId={openId} />
    </div>
  );
};

export default ServicesCatalogModule;
