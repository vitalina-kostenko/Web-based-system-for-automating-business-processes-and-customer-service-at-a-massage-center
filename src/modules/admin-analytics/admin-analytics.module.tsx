import { CalendarCheck, Percent, TrendingUp, Wallet } from "lucide-react";
import { inLastDays, listAppointments, masterUtilization, topServices } from "@/entities/appointment";
import { listMastersWithSchedule } from "@/entities/master";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { AnalyticsBarsComponent } from "@/modules/admin-analytics/elements/analytics-bars";
import { StatsGridComponent } from "@/shared/components/stats-grid";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";
import { PERIOD_DAYS } from "@/modules/admin-analytics/admin-analytics.constants";

// module
const AdminAnalyticsModule = async () => {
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
      <PageTitle>{t("Analytics for")}{" "}{PERIOD_DAYS} {t("days")}</PageTitle>
      <StatsGridComponent
        stats={[
          { label: t("Visits"), info: t("Number of visits in the selected period."), value: items.length, icon: CalendarCheck },
          { label: t("Revenue"), info: t("Total of completed visits in the period."), value: formatPrice(revenue), icon: Wallet },
          { label: t("Average check"), info: t("Revenue divided by the number of visits."), value: formatPrice(items.length ? Math.round(revenue / items.length) : 0), icon: TrendingUp },
          { label: t("Utilisation"), info: t("What share of the masters' working hours is booked."), value: `${average}%`, icon: Percent },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsBarsComponent
          title={t("Popular services")}
          rows={popular.map((s) => ({ label: s.name, value: s.count, caption: `${s.count} · ${formatPrice(s.revenue)}` }))}
        />
        <AnalyticsBarsComponent
          title={t("Master utilisation")}
          rows={utilization.map((u) => ({ label: u.name, value: u.percent, caption: `${u.percent}%` }))}
        />
      </div>
    </div>
  );
};

export default AdminAnalyticsModule;
