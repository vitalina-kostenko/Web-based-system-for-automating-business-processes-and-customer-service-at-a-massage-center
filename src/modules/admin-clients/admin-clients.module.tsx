import type { FC } from "react";
import { getClientRatingSummaries } from "@/entities/client-rating";
import { ClientsTableComponent } from "@/entities/appointment/ui/clients-table";
import { listAppointments, summarizeClients } from "@/entities/appointment";
import { listRemainders } from "@/entities/wallet";
import { WalletRemaindersComponent } from "@/modules/admin-clients/elements/wallet-remainders";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { walletSearch?: string }

// module
const AdminClientsModule: FC<Readonly<IProps>> = async (props) => {
  const { walletSearch } = props;
  const search = (walletSearch ?? "").trim().slice(0, 100);
  const t = await getT();
  const admin = await requireAdmin();
  const remainders = await listRemainders(admin.id, search);
  const clients = summarizeClients(await listAppointments());

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Clients")}</PageTitle>
        <p className="text-sm text-muted">{t("The whole client base of the centre:")}{" "}{clients.length}</p>
      </div>
      <ClientsTableComponent clients={clients} ratings={await getClientRatingSummaries(clients.map((c) => c.clientId))} />
      <WalletRemaindersComponent items={remainders.items} total={remainders.total} search={search} />
    </div>
  );
};

export default AdminClientsModule;
