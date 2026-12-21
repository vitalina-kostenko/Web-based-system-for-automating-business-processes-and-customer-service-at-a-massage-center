import { getClientRatingSummaries } from "@/entities/client-rating";
import { ClientsTableComponent } from "@/entities/appointment/ui/clients-table";
import { listAppointments, summarizeClients } from "@/entities/appointment";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// module
const AdminClientsModule = async () => {
  const t = await getT();
  await requireAdmin();
  const clients = summarizeClients(await listAppointments());

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Clients")}</PageTitle>
        <p className="text-sm text-muted">{t("The whole client base of the centre:")}{" "}{clients.length}</p>
      </div>
      <ClientsTableComponent clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
};

export default AdminClientsModule;
