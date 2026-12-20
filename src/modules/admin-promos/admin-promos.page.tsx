import { Banknote, CalendarCheck, Tag, Users } from "lucide-react";
import { StatusBadge, type AppointmentStatus } from "@/entities/appointment";
import { listPromoCodes, promoUsageByCode, promoUsageTotals, recentPromoUses } from "@/entities/promo";
import { PromoForm, PromoToggle } from "@/features/manage-promo";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { Badge } from "@/shared/ui";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { StatsGrid } from "@/widgets/stats-grid";

// component
export async function AdminPromosPage() {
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
  // return
  return (
    <div className="space-y-6">
      <h1 className="page-title">{t("Промокоди")}</h1>
      <StatsGrid
        stats={[
          { label: "Використань", info: "Скільки разів клієнти застосували промокод під час запису.", value: totals.uses, icon: Tag },
          { label: "Клієнтів скористалось", info: "Унікальні клієнти: той, хто взяв код двічі, рахується один раз.", value: totals.people, icon: Users },
          { label: "Знижок надано", info: "Скільки гривень клієнти зекономили. Скасовані записи й неявки не враховано.", value: formatPrice(totals.saved), icon: Banknote },
          { label: "Виручка з промокодами", info: "Сума записів, оформлених із промокодом, без скасованих і неявок.", value: formatPrice(totals.revenue), icon: CalendarCheck },
        ]}
      />
      <PromoForm />
      <ul className="grid gap-3 md:grid-cols-2">
        {promos.map((promo) => {
          const stats = usageByCode.get(promo.code);
          const share = promo.maxUses ? Math.min(100, Math.round((promo.usedCount / promo.maxUses) * 100)) : 0;
          return (
            <li key={promo.id} className="card space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-semibold">{promo.code}</p>
                  <p className="text-sm text-muted">
                    {promo.kind === "percent" ? `${promo.value}%` : `${promo.value} ₴`} · {t("використано")} {promo.usedCount}
                    {promo.maxUses ? ` ${t("з")} ${promo.maxUses}` : ""}
                    {promo.expiresAt ? ` · ${t("до")} ${promo.expiresAt.toLocaleDateString(localeTags[locale])}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={promo.active ? "success" : "neutral"}>{promo.active ? t("Активний") : t("Вимкнений")}</Badge>
                  <PromoToggle id={promo.id} active={promo.active} />
                </div>
              </div>
              {promo.maxUses ? (
                <div className="h-2 rounded-full bg-soft" role="progressbar" aria-valuenow={share} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-2 rounded-full bg-brand" style={{ width: `${share}%` }} />
                </div>
              ) : null}
              <dl className="grid grid-cols-3 gap-3 border-t border-border pt-3 text-sm">
                <div>
                  <dt className="text-muted">{t("Клієнтів")}</dt>
                  <dd className="text-lg font-semibold">{stats?.people ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t("Знижок надано")}</dt>
                  <dd className="text-lg font-semibold">{formatPrice(stats?.saved ?? 0)}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t("Виручка")}</dt>
                  <dd className="text-lg font-semibold">{formatPrice(stats?.revenue ?? 0)}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
      <section className="card space-y-3">
        <h2 className="font-semibold">{t("Останні використання")}</h2>
        {recent.length === 0 && <p className="text-sm text-muted">{t("Промокодами ще ніхто не користувався")}</p>}
        <ul className="divide-y divide-border">
          {recent.map((use) => (
            <li key={use.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{use.clientName}</p>
                <p className="truncate text-muted">{t(use.serviceName)} · {formatDateTime(use.usedAt, localeTags[locale])}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted">{use.code}</span>
                <span className="font-semibold">−{formatPrice(use.saved)}</span>
                <StatusBadge status={use.status as AppointmentStatus} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
