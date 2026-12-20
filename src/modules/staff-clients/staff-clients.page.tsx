import { getClientRatingSummaries } from "@/entities/client-rating";
import { listAppointments, summarizeClients } from "@/entities/appointment";
import { getMasterByUserId } from "@/entities/master";
import { requireStaff } from "@/shared/services/auth/session.service";
import { ClientsTable } from "@/widgets/clients-table";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function StaffClientsPage() {
  const t = await getT();
  const user = await requireStaff();
  const master = await getMasterByUserId(user.id);
  const clients = master ? summarizeClients(await listAppointments({ masterId: master.id })) : [];
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t("Мої клієнти")}</h1>
        <p className="text-sm text-muted">{t("Клієнти, які записувались саме до вас:")}{" "}{clients.length}</p>
      </div>
      <ClientsTable clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
}
