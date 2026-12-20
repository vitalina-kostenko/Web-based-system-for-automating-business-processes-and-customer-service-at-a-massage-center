import { getClientRatingSummaries } from "@/entities/client-rating";
import { listAppointments, summarizeClients } from "@/entities/appointment";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { ClientsTable } from "@/widgets/clients-table";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function AdminClientsPage() {
  const t = await getT();
  await requireAdmin();
  const clients = summarizeClients(await listAppointments());
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t("Клієнти")}</h1>
        <p className="text-sm text-muted">{t("Уся клієнтська база центру:")}{" "}{clients.length}</p>
      </div>
      <ClientsTable clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
}
