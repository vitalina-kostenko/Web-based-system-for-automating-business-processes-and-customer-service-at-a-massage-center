import { Users, Star, TriangleAlert } from "lucide-react";
import type { IClientRatingSummary } from "@/shared/interfaces";
import type { IClientSummary } from "@/entities/appointment/lib/clients.util";
import { RELIABILITY_LABELS } from "@/entities/appointment/lib/reliability.util";
import { Badge, Card, TableHead, type TableColumn } from "@/shared/ui";
import { formatDateTime, formatPrice, initials } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";

// interface
interface IProps { clients: IClientSummary[]; ratings?: Map<string, IClientRatingSummary> }

// constant
const CLIENT_COLUMNS: TableColumn[] = [
  { label: "Клієнт" },
  { label: "Надійність" },
  { label: "Оцінка майстрів" },
  { label: "Візити" },
  { label: "Останній" },
  { label: "Наступний" },
  { label: "Сума", align: "right" },
];

// component
async function ClientsTableComponent({ clients, ratings }: IProps) {
  const locale = await getLocale();
  const t = await getT();
  if (clients.length === 0) {
    // return
    return (
      <Card className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted">
      <Users className="size-8 text-border" />
      {t("Клієнтів поки немає. Вони з'являться після першого запису.")}</Card>
    );
  }
  // return
  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-[560px] text-sm">
        <TableHead columns={CLIENT_COLUMNS.map((column) => ({ ...column, label: t(column.label) }))} />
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
              <td className="px-4 py-3" title={t(RELIABILITY_LABELS[client.reliability.tier].hint)}>
                <Badge
                  tone={
                    client.reliability.tier === "top" ? "success" : client.reliability.tier === "prepay" ? "danger" : client.reliability.tier === "regular" ? "warn" : "neutral"
                  }
                >
                  {t(RELIABILITY_LABELS[client.reliability.tier].title)} · {client.reliability.score}
                </Badge>
              </td>
              <td className="px-4 py-3">
                {(() => {
                  const r = ratings?.get(client.clientId);
                  if (!r) return <span className="text-xs text-muted">-</span>;
                  return (
                    <span
                      className={r.attention ? "flex items-center gap-1 text-warn" : "flex items-center gap-1"}
                      title={t("Пунктуальність {punctuality} · Ввічливість {politeness} · Рекомендації {followsAdvice}", { punctuality: r.punctuality, politeness: r.politeness, followsAdvice: r.followsAdvice })}
                    >
                      {r.attention ? <TriangleAlert className="size-3.5" /> : <Star className="size-3.5 fill-warn text-warn" />}
                      {r.average} <span className="text-xs text-muted">({r.count})</span>
                    </span>
                  );
                })()}
              </td>
              <td className="px-4 py-3 tabular-nums">{client.visits}</td>
              <td className="px-4 py-3 text-muted">{client.lastVisit ? formatDateTime(client.lastVisit, LOCALE_TAGS[locale]) : "-"}</td>
              <td className="px-4 py-3">{client.nextVisit ? formatDateTime(client.nextVisit, LOCALE_TAGS[locale]) : <span className="text-muted">-</span>}</td>
              <td className="px-4 py-3 text-right font-medium tabular-nums">{formatPrice(client.spent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export default ClientsTableComponent;
