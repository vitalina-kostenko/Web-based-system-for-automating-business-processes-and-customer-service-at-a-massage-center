import { listServices } from "@/entities/service";
import { ServiceFormComponent, ServiceToggleComponent } from "@/features/manage-service";
import { Badge, Card, PageTitle } from "@/shared/ui";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";

// component
async function AdminServicesPageComponent() {
  const t = await getT();
  await requireAdmin();
  const services = await listServices(false);
  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Послуги")}</PageTitle>
      <ServiceFormComponent />
      <ul className="grid gap-3 md:grid-cols-2">
        {services.map((service) => (
          <Card as="li" className="flex items-center justify-between gap-3" key={service.id}>
            <div>
              <p className="font-medium">{t(service.name)}</p>
              <p className="text-sm text-muted">
                {service.durationMin} {t("хв ·")}{" "}{formatPrice(service.price)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={service.active ? "success" : "neutral"}>{service.active ? t("Активна") : t("Вимкнена")}</Badge>
              <ServiceToggleComponent id={service.id} active={service.active} />
            </div>
          </Card>
        ))}
      </ul>
    </div>
  );
}

export default AdminServicesPageComponent;
