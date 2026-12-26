import type { FC } from "react";
import { AUDIT_LABELS, listAudit } from "@/entities/audit";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { ROLE_LABELS, toRole } from "@/shared/constants/roles.constants";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { inDates, matchesText, shownCount, type Filters } from "@/shared/utils/filters.util";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { ShowMoreComponent } from "@/shared/components/show-more";
import { formatDateTime } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card, TableHead, PageTitle } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { AUDIT_COLUMNS, AUDIT_DAYS, AUDIT_LIMIT, AUDIT_STEP, GROUPS } from "@/modules/admin-audit/admin-audit.constants";

// interface
interface IProps { filters: Filters }

function describe(details: Record<string, unknown>) {
  return Object.entries(details)
    .filter(([, value]) => value !== "" && value !== null && value !== undefined)
    .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`)
    .join(" · ");
}

// module
const AdminAuditModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const locale = await getLocale();
  const t = await getT();
  await requireAdmin();
  const group = GROUPS.find((item) => item.value === filters.type);

  const found = (await listAudit({ sinceDays: AUDIT_DAYS, limit: AUDIT_LIMIT })).filter(
    (row) =>
      (!group || group.prefixes.some((prefix) => row.action.startsWith(prefix))) &&
      inDates(todayIso(row.createdAt), filters.from, filters.to) &&
      matchesText(filters.q, row.actorName, t(row.actorName || "System"), t(AUDIT_LABELS[row.action] ?? row.action), describe(row.details)),
  );

  const rows = found.slice(0, shownCount(filters, AUDIT_STEP));

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Person, action or details" },
    { kind: "select", name: "type", all: "All events", options: GROUPS },
    { kind: "date", name: "from", placeholder: "From date", max: filters.to || todayIso() },
    { kind: "date", name: "to", placeholder: "To date", min: filters.from, max: todayIso() },
  ];

  // return
  return (
    <div className="space-y-5">
      <div>
        <PageTitle>{t("Activity log")}</PageTitle>
        <p className="text-sm text-muted">
          {t("Who changed bookings, money, team, services and security settings, and when. Kept for 90 days; entries cannot be edited.")}</p>
      </div>
      <FilterBarComponent fields={fields} found={found.length} />
      {rows.length === 0 ? (
        <EmptyStateComponent>{t(found.length || Object.keys(filters).length ? "Nothing found. Change the filters." : "No events yet.")}</EmptyStateComponent>
      ) : (
        <Card className="overflow-x-auto p-0" role="region" tabIndex={0} aria-label={t("Activity log")}>
          <table className="w-full text-sm">
            <TableHead columns={AUDIT_COLUMNS.map((label) => ({ label: t(label) }))} />
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDateTime(row.createdAt, LOCALE_TAGS[locale])}</td>
                  <td className="px-4 py-2.5">
                    {t(row.actorName || "System")}
                    {row.actorRole && <span className="block text-xs text-muted">{t(ROLE_LABELS[toRole(row.actorRole)])}</span>}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{t(AUDIT_LABELS[row.action] ?? row.action)}</td>
                  <td className="max-w-md px-4 py-2.5 text-xs text-muted">{describe(row.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <ShowMoreComponent path="/dashboard/admin/audit" filters={filters} shown={rows.length} total={found.length} step={AUDIT_STEP} />
    </div>
  );
};

export default AdminAuditModule;
