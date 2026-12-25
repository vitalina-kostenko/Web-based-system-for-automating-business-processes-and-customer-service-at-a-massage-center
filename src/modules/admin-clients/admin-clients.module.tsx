import type { FC } from "react";
import { getClientRatingSummaries } from "@/entities/client-rating";
import { ClientsTableComponent } from "@/entities/appointment/ui/clients-table";
import { listAppointments, RELIABILITY_LABELS, summarizeClients } from "@/entities/appointment";
import { listRemainders } from "@/entities/wallet";
import { WalletRemaindersComponent } from "@/modules/admin-clients/elements/wallet-remainders";
import { CLIENT_ORDERS, CLIENTS_STEP, VISIT_STATES } from "@/modules/admin-clients/admin-clients.constants";
import { filterClients } from "@/modules/admin-clients/client-filters.util";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { ShowMoreComponent } from "@/shared/components/show-more";
import { shownCount, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { filters: Filters }

// module
const AdminClientsModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const search = filters.wallet ?? "";
  const t = await getT();
  const admin = await requireAdmin();
  const remainders = await listRemainders(admin.id, search);
  const clients = summarizeClients(await listAppointments());

  const found = filterClients(clients, filters);
  const shown = found.slice(0, shownCount(filters, CLIENTS_STEP));

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Client name or email" },
    { kind: "select", name: "tier", all: "Any reliability", options: Object.entries(RELIABILITY_LABELS).map(([value, { title }]) => ({ value, label: title })) },
    { kind: "select", name: "visits", all: "All clients", options: VISIT_STATES },
    { kind: "select", name: "sort", all: "Most visits first", options: CLIENT_ORDERS },
  ];

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Clients")}</PageTitle>
        <p className="text-sm text-muted">{t("The whole client base of the centre:")}{" "}{clients.length}</p>
      </div>
      <FilterBarComponent fields={fields} found={found.length} />
      {clients.length > 0 && found.length === 0 ? (
        <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>
      ) : (
        <ClientsTableComponent clients={shown} ratings={await getClientRatingSummaries(shown.map((c) => c.clientId))} />
      )}
      <ShowMoreComponent path="/dashboard/admin/clients" filters={filters} shown={shown.length} total={found.length} step={CLIENTS_STEP} />
      <WalletRemaindersComponent items={remainders.items} total={remainders.total} search={search} filters={filters} />
    </div>
  );
};

export default AdminClientsModule;
