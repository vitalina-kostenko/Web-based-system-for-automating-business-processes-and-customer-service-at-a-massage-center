import { getClientRatingSummaries } from "@/entities/client-rating";
import { listAppointments, summarizeClients } from "@/entities/appointment";
import { requireAdmin } from "@/shared/lib/auth/session.service";
import { ClientsTable } from "@/widgets/clients-table";

// page
export async function AdminClientsPage() {
  await requireAdmin();
  const clients = summarizeClients(await listAppointments());
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Клієнти</h1>
        <p className="text-sm text-muted">Уся клієнтська база центру: {clients.length}</p>
      </div>
      <ClientsTable clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
    </div>
  );
}
