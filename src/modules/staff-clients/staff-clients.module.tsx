import { getClientRatingSummaries } from "@/entities/client-rating";
import { ClientsTableComponent } from "@/entities/appointment/ui/clients-table";
import { listAppointments, summarizeClients } from "@/entities/appointment";
import { getMasterByUserId } from "@/entities/master";
import { requireStaff } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// module
const StaffClientsModule = async () => {
  const t = await getT();
  const user = await requireStaff();
  const master = await getMasterByUserId(user.id);
  const clients = master ? summarizeClients(await listAppointments({ masterId: master.id })) : [];

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("My clients")}</PageTitle>
        <p className="text-sm text-muted">{t("Clients who have booked with you:")}{" "}{clients.length}</p>
      </div>
      <ClientsTableComponent clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
};

export default StaffClientsModule;
