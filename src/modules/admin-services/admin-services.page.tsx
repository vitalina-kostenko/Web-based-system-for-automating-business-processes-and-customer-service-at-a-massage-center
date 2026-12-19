import { listServices } from "@/entities/service";
import { ServiceForm, ServiceToggle } from "@/features/manage-service";
import { Badge } from "@/shared/ui";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function AdminServicesPage() {
  const t = await getT();
  await requireAdmin();
  const services = await listServices(false);
  // return
  return (
    <div className="space-y-6">
      <h1 className="page-title">{t("Послуги")}</h1>
      <ServiceForm />
      <ul className="grid gap-3 md:grid-cols-2">
        {services.map((service) => (
          <li key={service.id} className="card flex items-center justify-between gap-3">
            <div>
              <p className="font-medium">{t(service.name)}</p>
              <p className="text-sm text-muted">
                {service.durationMin} {t("хв ·")}{" "}{formatPrice(service.price)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={service.active ? "success" : "neutral"}>{service.active ? t("Активна") : t("Вимкнена")}</Badge>
              <ServiceToggle id={service.id} active={service.active} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
