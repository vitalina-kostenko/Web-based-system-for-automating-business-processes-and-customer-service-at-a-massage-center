import { CalendarCheck, Percent, TrendingUp, Wallet } from "lucide-react";
import { inLastDays, listAppointments, masterUtilization, topServices } from "@/entities/appointment";
import { listMastersWithSchedule } from "@/entities/master";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { AnalyticsBarsComponent } from "@/modules/admin-analytics/elements";
import { StatsGridComponent } from "@/shared/components";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

const PERIOD_DAYS = 30;

// component
async function AdminAnalyticsPageComponent() {
  const t = await getT();
  await requireAdmin();
  const [all, masters] = await Promise.all([listAppointments(), listMastersWithSchedule()]);
  const items = inLastDays(all, PERIOD_DAYS);
  const revenue = items.filter((i) => i.status === "completed").reduce((sum, i) => sum + i.price, 0);
  const utilization = masterUtilization(items, masters, PERIOD_DAYS);
  const average = utilization.length
    ? Math.round(utilization.reduce((sum, u) => sum + u.percent, 0) / utilization.length)
    : 0;
  const popular = topServices(items);

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Аналітика за")}{" "}{PERIOD_DAYS} {t("днів")}</PageTitle>
      <StatsGridComponent
        stats={[
          { label: t("Візитів"), info: t("Кількість візитів за обраний період."), value: items.length, icon: CalendarCheck },
          { label: t("Дохід"), info: t("Сума завершених візитів за період."), value: formatPrice(revenue), icon: Wallet },
          { label: t("Середній чек"), info: t("Дохід, поділений на кількість візитів."), value: formatPrice(items.length ? Math.round(revenue / items.length) : 0), icon: TrendingUp },
          { label: t("Завантаження"), info: t("Яку частку робочих годин майстрів зайнято записами."), value: `${average}%`, icon: Percent },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsBarsComponent
          title={t("Популярні послуги")}
          rows={popular.map((s) => ({ label: s.name, value: s.count, caption: `${s.count} · ${formatPrice(s.revenue)}` }))}
        />
        <AnalyticsBarsComponent
          title={t("Завантаження майстрів")}
          rows={utilization.map((u) => ({ label: u.name, value: u.percent, caption: `${u.percent}%` }))}
        />
      </div>
    </div>
  );
}

export default AdminAnalyticsPageComponent;
