import type { FC } from "react";
import { listServices } from "@/entities/service";
import { ServiceFormComponent } from "@/modules/admin-services/elements/service-form";
import { ServiceToggleComponent } from "@/modules/admin-services/elements/service-toggle";
import { Badge, Card, PageTitle } from "@/shared/ui";
import { SERVICE_STATES } from "@/modules/admin-services/admin-services.constants";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { matchesText, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { filters: Filters }

// module
const AdminServicesModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const t = await getT();
  await requireAdmin();
  const services = await listServices(false);

  const found = services.filter(
    (service) =>
      matchesText(filters.q, service.name, t(service.name), service.description, t(service.description)) &&
      (!filters.category || service.category === filters.category) &&
      (!filters.state || service.active === (filters.state === "active")),
  );

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Service title" },
    { kind: "select", name: "category", all: "All categories", options: [...new Set(services.map((service) => service.category))].map((category) => ({ value: category, label: category })) },
    { kind: "select", name: "state", all: "Any status", options: SERVICE_STATES },
  ];

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Services")}</PageTitle>
      <ServiceFormComponent />
      <FilterBarComponent fields={fields} found={found.length} />
      {services.length > 0 && found.length === 0 && <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>}
      <ul className="grid gap-3 [&>*]:min-w-0 md:grid-cols-2">
        {found.map((service) => (
          <Card as="li" className="flex items-center justify-between gap-3" key={service.id}>
            <div>
              <p className="font-medium">{t(service.name)}</p>
              <p className="text-sm text-muted">
                {service.durationMin} {t("min ·")}{" "}{formatPrice(service.price)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={service.active ? "success" : "neutral"}>{service.active ? t("Active (feminine)") : t("Disabled (feminine)")}</Badge>
              <ServiceToggleComponent id={service.id} active={service.active} />
            </div>
          </Card>
        ))}
      </ul>
    </div>
  );
};

export default AdminServicesModule;
