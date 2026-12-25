import type { FC } from "react";
import { Banknote, CalendarCheck, Tag, Users } from "lucide-react";
import { StatusBadgeComponent } from "@/entities/appointment/ui/status-badge";
import { type AppointmentStatus } from "@/entities/appointment";
import { listPromoCodes, promoUsageByCode, promoUsageTotals, recentPromoUses } from "@/entities/promo";
import { PromoFormComponent } from "@/modules/admin-promos/elements/promo-form";
import { PromoToggleComponent } from "@/modules/admin-promos/elements/promo-toggle";
import { PROMO_STATES } from "@/modules/admin-promos/admin-promos.constants";
import { promoState } from "@/modules/admin-promos/promo-state.util";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { matchesText, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { Badge, Card, PageTitle } from "@/shared/ui";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { StatsGridComponent } from "@/shared/components/stats-grid";

// interface
interface IProps { filters: Filters }

// module
const AdminPromosModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const t = await getT();
  const locale = await getLocale();
  await requireAdmin();

  const [promos, usage, totals, recent] = await Promise.all([
    listPromoCodes(),
    promoUsageByCode(),
    promoUsageTotals(),
    recentPromoUses(),
  ]);

  const usageByCode = new Map(usage.map((row) => [row.code, row]));

  const found = promos.filter((promo) => matchesText(filters.q, promo.code) && (!filters.state || promoState(promo) === filters.state));

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Promo code" },
    { kind: "select", name: "state", all: "Any status", options: PROMO_STATES },
  ];

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Promo codes")}</PageTitle>
      <StatsGridComponent
        stats={[
          { label: "Uses", info: "How many times customers applied a promo code when booking.", value: totals.uses, icon: Tag },
          { label: "Customers who used codes", info: "Unique customers: someone who used a code twice counts once.", value: totals.people, icon: Users },
          { label: "Discounts given", info: "How much customers saved in total. Cancelled bookings and no-shows are not counted.", value: formatPrice(totals.saved), icon: Banknote },
          { label: "Revenue with promo codes", info: "Total of bookings made with a promo code, without cancellations and no-shows.", value: formatPrice(totals.revenue), icon: CalendarCheck },
        ]}
      />
      <PromoFormComponent />
      <FilterBarComponent fields={fields} found={found.length} />
      {promos.length > 0 && found.length === 0 && <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>}
      <ul className="grid gap-3 [&>*]:min-w-0 md:grid-cols-2">
        {found.map((promo) => {
          const stats = usageByCode.get(promo.code);
          const share = promo.maxUses ? Math.min(100, Math.round((promo.usedCount / promo.maxUses) * 100)) : 0;

          return (
            <Card as="li" className="space-y-4" key={promo.id}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-semibold">{promo.code}</p>
                  <p className="text-sm text-muted">
                    {promo.kind === "percent" ? `${promo.value}%` : `${promo.value} ₴`} · {t("used")} {promo.usedCount}
                    {promo.maxUses ? ` ${t("of")} ${promo.maxUses}` : ""}
                    {promo.expiresAt ? ` · ${t("to")} ${promo.expiresAt.toLocaleDateString(LOCALE_TAGS[locale])}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={promo.active ? "success" : "neutral"}>{promo.active ? t("Active") : t("Disabled")}</Badge>
                  <PromoToggleComponent id={promo.id} active={promo.active} />
                </div>
              </div>
              {promo.maxUses ? (
                <div className="h-2 rounded-full bg-soft" role="progressbar" aria-label={`${promo.code}: ${promo.usedCount} / ${promo.maxUses}`} aria-valuenow={share} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-2 rounded-full bg-brand" style={{ width: `${share}%` }} />
                </div>
              ) : null}
              <dl className="grid grid-cols-3 gap-3 border-t border-border pt-3 text-sm">
                {[
                  { label: "Clients (count)", value: stats?.people ?? 0 },
                  { label: "Discounts given", value: formatPrice(stats?.saved ?? 0) },
                  { label: "Takings", value: formatPrice(stats?.revenue ?? 0) },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-muted">{t(label)}</dt>
                    <dd className="text-lg font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          );
        })}
      </ul>
      <Card as="section" className="space-y-3">
        <h2 className="font-semibold">{t("Recent uses")}</h2>
        {recent.length === 0 && <p className="text-sm text-muted">{t("Nobody has used promo codes yet")}</p>}
        <ul className="divide-y divide-border">
          {recent.map((use) => (
            <li key={use.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{use.clientName}</p>
                <p className="truncate text-muted">{t(use.serviceName)} · {formatDateTime(use.usedAt, LOCALE_TAGS[locale])}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted">{use.code}</span>
                <span className="font-semibold">−{formatPrice(use.saved)}</span>
                <StatusBadgeComponent status={use.status as AppointmentStatus} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default AdminPromosModule;
