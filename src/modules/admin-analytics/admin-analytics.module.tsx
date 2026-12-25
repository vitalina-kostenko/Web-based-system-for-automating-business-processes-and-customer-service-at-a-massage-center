import type { FC } from "react";
import { CalendarCheck, Percent, TrendingUp, Wallet } from "lucide-react";
import { listAppointments, masterUtilization, topServices } from "@/entities/appointment";
import { listMastersWithSchedule } from "@/entities/master";
import { cityOptions, listLocations } from "@/entities/location";
import { analyticsPeriod } from "@/modules/admin-analytics/analytics-period.util";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import type { Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { AnalyticsBarsComponent } from "@/modules/admin-analytics/elements/analytics-bars";
import { StatsGridComponent } from "@/shared/components/stats-grid";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";
import { PERIODS } from "@/modules/admin-analytics/admin-analytics.constants";

// interface
interface IProps { filters: Filters }

// module
const AdminAnalyticsModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const t = await getT();
  await requireAdmin();
  const [all, everyone, locations] = await Promise.all([listAppointments(), listMastersWithSchedule(), listLocations()]);
  const period = analyticsPeriod(filters);
  const inCity = filters.city ? everyone.filter((master) => master.locationId === filters.city) : everyone;
  const masters = filters.master ? inCity.filter((master) => master.id === filters.master) : inCity;
  const known = new Set(masters.map((master) => master.id));
  const items = all.filter((item) => item.status !== "cancelled" && known.has(item.masterId) && item.startsAt >= period.start && item.startsAt <= period.end);
  const completed = items.filter((item) => item.status === "completed");
  const revenue = completed.reduce((sum, item) => sum + item.price, 0);
  const utilization = masterUtilization(items, masters.filter((master) => master.active), period.days, period.end).sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name, "uk"));

  const average = utilization.length
    ? Math.round(utilization.reduce((sum, u) => sum + u.percent, 0) / utilization.length)
    : 0;

  const popular = topServices(completed);

  const fields: IFilterField[] = [
    { kind: "select", name: "period", all: "Last 30 days", options: PERIODS, clears: ["from", "to"] },
    ...(filters.period === "custom"
      ? [
          { kind: "date" as const, name: "from", placeholder: "From date", max: filters.to || todayIso() },
          { kind: "date" as const, name: "to", placeholder: "To date", min: filters.from, max: todayIso() },
        ]
      : []),
    { kind: "select", name: "city", all: "All cities", options: cityOptions(locations), clears: ["master"] },
    { kind: "select", name: "master", all: "All masters", options: inCity.map((master) => ({ value: master.id, label: master.name })) },
  ];

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Analytics for")}{" "}{period.days} {t("days")}</PageTitle>
      <FilterBarComponent fields={fields} />
      <StatsGridComponent
        stats={[
          { label: t("Visits"), info: t("Number of visits in the selected period."), value: items.length, icon: CalendarCheck },
          { label: t("Revenue"), info: t("Total of completed visits in the period."), value: formatPrice(revenue), icon: Wallet },
          { label: t("Average check"), info: t("Revenue divided by the number of completed visits."), value: formatPrice(completed.length ? Math.round(revenue / completed.length) : 0), icon: TrendingUp },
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
