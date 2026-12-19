import { Users } from "lucide-react";
import { reliabilityLabels, type ClientSummary } from "@/entities/appointment";
import { Badge } from "@/shared/ui";
import { formatDateTime, formatPrice, initials } from "@/shared/lib/format.util";

// interface
type ClientsTableProps = { clients: ClientSummary[] };

// component
export function ClientsTable({ clients }: ClientsTableProps) {
  if (clients.length === 0) {
    // return
    return (
      <div className="card flex flex-col items-center gap-2 py-10 text-center text-sm text-muted">
        <Users className="size-8 text-border" />
        Клієнтів поки немає. Вони з&apos;являться після першого запису.
      </div>
    );
  }
  // return
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Клієнт</th>
            <th className="px-4 py-3 font-medium">Надійність</th>
            <th className="px-4 py-3 font-medium">Візити</th>
            <th className="px-4 py-3 font-medium">Останній</th>
            <th className="px-4 py-3 font-medium">Наступний</th>
            <th className="px-4 py-3 text-right font-medium">Сума</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {clients.map((client) => (
            <tr key={client.email} className="transition-colors hover:bg-soft/60">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-semibold text-brand">
                    {initials(client.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{client.name}</p>
                    <p className="truncate text-xs text-muted">{client.email}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3" title={reliabilityLabels[client.reliability.tier].hint}>
                <Badge
                  tone={
                    client.reliability.tier === "top" ? "success" : client.reliability.tier === "prepay" ? "danger" : client.reliability.tier === "regular" ? "warn" : "neutral"
                  }
                >
                  {reliabilityLabels[client.reliability.tier].title} · {client.reliability.score}
                </Badge>
              </td>
              <td className="px-4 py-3 tabular-nums">{client.visits}</td>
              <td className="px-4 py-3 text-muted">{client.lastVisit ? formatDateTime(client.lastVisit) : "—"}</td>
              <td className="px-4 py-3">{client.nextVisit ? formatDateTime(client.nextVisit) : <span className="text-muted">—</span>}</td>
              <td className="px-4 py-3 text-right font-medium tabular-nums">{formatPrice(client.spent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
