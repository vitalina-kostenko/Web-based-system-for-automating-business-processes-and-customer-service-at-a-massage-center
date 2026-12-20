import Link from "next/link";
import { auditLabels, listAudit } from "@/entities/audit";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { roleLabels, toRole } from "@/shared/constants/roles.constants";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";
import { Card, TableHead, PageTitle } from "@/shared/ui";
import { EmptyState } from "@/shared/components";
import { AUDIT_COLUMNS } from "./admin-audit.constants";

// interface
type AdminAuditPageProps = { action?: string };

const groups: { label: string; prefix: string }[] = [
  { label: "Усі", prefix: "" },
  { label: "Записи", prefix: "appointment." },
  { label: "Гроші", prefix: "payment." },
  { label: "Команда", prefix: "team." },
  { label: "Послуги й графік", prefix: "service." },
  { label: "Безпека акаунтів", prefix: "account." },
];

function describe(details: Record<string, unknown>) {
  return Object.entries(details)
    .filter(([, value]) => value !== "" && value !== null && value !== undefined)
    .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`)
    .join(" · ");
}

// component
export async function AdminAuditPage({ action }: AdminAuditPageProps) {
  const locale = await getLocale();
  const t = await getT();
  await requireAdmin();
  const prefix = groups.find((g) => g.prefix === action)?.prefix ?? "";
  const rows = (await listAudit({ sinceDays: 90, limit: 500 })).filter((row) => row.action.startsWith(prefix));
  // return
  return (
    <div className="space-y-5">
      <div>
        <PageTitle>{t("Журнал дій")}</PageTitle>
        <p className="text-sm text-muted">
          {t("Хто й коли змінював записи, гроші, команду, послуги та налаштування безпеки. Зберігається 90 днів, змінити записи не можна.")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {groups.map((group) => (
          <Link
            key={group.label}
            href={group.prefix ? `/dashboard/admin/audit?action=${group.prefix}` : "/dashboard/admin/audit"}
            className={cn("rounded-full border px-3 py-1 text-sm", prefix === group.prefix ? "border-brand bg-brand/10 text-brand" : "border-border hover:bg-soft")}
          >
            {t(group.label)}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState>{t("Подій поки немає.")}</EmptyState>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <TableHead columns={AUDIT_COLUMNS.map((label) => ({ label: t(label) }))} />
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDateTime(row.createdAt, localeTags[locale])}</td>
                  <td className="px-4 py-2.5">
                    {t(row.actorName || "Система")}
                    {row.actorRole && <span className="block text-xs text-muted">{t(roleLabels[toRole(row.actorRole)])}</span>}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{t(auditLabels[row.action] ?? row.action)}</td>
                  <td className="max-w-md px-4 py-2.5 text-xs text-muted">{describe(row.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
