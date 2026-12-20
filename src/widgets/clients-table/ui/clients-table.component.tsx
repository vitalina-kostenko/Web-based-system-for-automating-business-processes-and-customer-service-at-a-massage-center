import { Users } from "lucide-react";
import { reliabilityLabels, type ClientSummary } from "@/entities/appointment";
import { Badge } from "@/shared/ui";
import type { ClientRatingSummary } from "@/entities/client-rating";
import { Star, TriangleAlert } from "lucide-react";
import { formatDateTime, formatPrice, initials } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";

// interface
type ClientsTableProps = { clients: ClientSummary[]; ratings?: Map<string, ClientRatingSummary> };

// component
export async function ClientsTable({ clients, ratings }: ClientsTableProps) {
  const locale = await getLocale();
  const t = await getT();
  if (clients.length === 0) {
    // return
    return (
      <div className="card flex flex-col items-center gap-2 py-10 text-center text-sm text-muted">
        <Users className="size-8 text-border" />
        {t("Клієнтів поки немає. Вони з'являться після першого запису.")}</div>
    );
  }
  // return
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">{t("Клієнт")}</th>
            <th className="px-4 py-3 font-medium">{t("Надійність")}</th>
            <th className="px-4 py-3 font-medium">{t("Оцінка майстрів")}</th>
            <th className="px-4 py-3 font-medium">{t("Візити")}</th>
            <th className="px-4 py-3 font-medium">{t("Останній")}</th>
            <th className="px-4 py-3 font-medium">{t("Наступний")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("Сума")}</th>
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
              <td className="px-4 py-3" title={t(reliabilityLabels[client.reliability.tier].hint)}>
                <Badge
                  tone={
                    client.reliability.tier === "top" ? "success" : client.reliability.tier === "prepay" ? "danger" : client.reliability.tier === "regular" ? "warn" : "neutral"
                  }
                >
                  {t(reliabilityLabels[client.reliability.tier].title)} · {client.reliability.score}
                </Badge>
              </td>
              <td className="px-4 py-3">
                {(() => {
                  const r = ratings?.get(client.clientId);
                  if (!r) return <span className="text-xs text-muted">—</span>;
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
              <td className="px-4 py-3 text-muted">{client.lastVisit ? formatDateTime(client.lastVisit, localeTags[locale]) : "—"}</td>
              <td className="px-4 py-3">{client.nextVisit ? formatDateTime(client.nextVisit, localeTags[locale]) : <span className="text-muted">—</span>}</td>
              <td className="px-4 py-3 text-right font-medium tabular-nums">{formatPrice(client.spent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
