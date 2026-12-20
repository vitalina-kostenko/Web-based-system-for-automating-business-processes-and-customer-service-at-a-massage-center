import { getClientRatingSummaries } from "@/entities/client-rating";
import { listAppointments, summarizeClients, ClientsTableComponent } from "@/entities/appointment";
import { getMasterByUserId } from "@/entities/master";
import { requireStaff } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// component
async function StaffClientsPageComponent() {
  const t = await getT();
  const user = await requireStaff();
  const master = await getMasterByUserId(user.id);
  const clients = master ? summarizeClients(await listAppointments({ masterId: master.id })) : [];
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Мої клієнти")}</PageTitle>
        <p className="text-sm text-muted">{t("Клієнти, які записувались саме до вас:")}{" "}{clients.length}</p>
      </div>
      <ClientsTableComponent clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
}

export default StaffClientsPageComponent;
