import { getServiceRatings } from "@/entities/review";
import { listServices } from "@/entities/service";
import { requireUser } from "@/shared/services/auth/session.service";
import { LandingServices } from "@/widgets/landing";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type ServicesCatalogPageProps = { openId?: string };

// component
export async function ServicesCatalogPage({ openId }: ServicesCatalogPageProps) {
  const t = await getT();
  await requireUser();
  const [services, ratings] = await Promise.all([listServices(), getServiceRatings()]);
  const rated = services.map((service) => ({ ...service, rating: ratings.get(service.id) }));
  // return
  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="page-title">{t("Усі масажі")}</h1>
        <p className="text-sm text-muted">{t("Оберіть процедуру, щоб побачити, кому вона підійде, які є протипоказання та скільки триває.")}</p>
      </div>
      <LandingServices services={rated} embedded initialOpenId={openId} />
    </div>
  );
}
