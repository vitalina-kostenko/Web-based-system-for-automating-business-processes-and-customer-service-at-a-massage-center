import { getClientRatingSummaries } from "@/entities/client-rating";
import { listAppointments, summarizeClients, ClientsTableComponent } from "@/entities/appointment";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// component
async function AdminClientsPageComponent() {
  const t = await getT();
  await requireAdmin();
  const clients = summarizeClients(await listAppointments());
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Клієнти")}</PageTitle>
        <p className="text-sm text-muted">{t("Уся клієнтська база центру:")}{" "}{clients.length}</p>
      </div>
      <ClientsTableComponent clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
}

export default AdminClientsPageComponent;
