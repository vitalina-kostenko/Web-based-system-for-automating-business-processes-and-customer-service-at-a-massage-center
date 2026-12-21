import type { FC } from "react";
import { CalendarClock, Hourglass, UserPlus, Users, Wallet } from "lucide-react";
import { listAppointments, splitByDay, summarizeClients } from "@/entities/appointment";
import { type ISessionUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { StatsGridComponent } from "@/shared/components/stats-grid";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import DashboardAppointmentsComponent, { } from "@/modules/dashboard/elements/dashboard-appointments/dashboard-appointments.component";
import DashboardGreetingComponent, { } from "@/modules/dashboard/elements/dashboard-greeting/dashboard-greeting.component";
import RevenueChartComponent, { } from "@/modules/dashboard/elements/revenue-chart/revenue-chart.component";
import TodayScheduleComponent, { } from "@/modules/dashboard/elements/today-schedule/today-schedule.component";
import { revenueByDay, sumCompleted } from "@/modules/dashboard/dashboard.util";

// interface
interface IProps { user: ISessionUser }

// component
const AdminOverviewComponent: FC<Readonly<IProps>> = async (props) => {
  const { user } = props;
  const t = await getT();
  const locale = await getLocale();
  const items = await listAppointments();
  const now = new Date();
  const { today } = splitByDay(items, now);
  const pending = items.filter((i) => i.status === "pending" && i.startsAt > now);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // return
  return (
    <>
      <DashboardGreetingComponent
        name={user.name}
        subtitle={t("Centre status today")}
        actions={[
          { href: "/dashboard/admin/team", label: t("Team"), icon: UserPlus },
          { href: "/dashboard/admin/calendar", label: t("Calendar"), icon: CalendarClock, primary: true },
        ]}
      />
      <StatsGridComponent
        stats={[
          { label: t("Bookings today"), info: t("All bookings for today across all masters."), value: today.length, icon: CalendarClock, accent: true },
          { label: t("Awaiting confirmation"), info: t("Bookings that a client created but nobody has confirmed yet. Confirm them or suggest another time."), value: pending.length, icon: Hourglass },
          { label: t("Clients (count)"), info: t("Unique clients who have ever booked."), value: summarizeClients(items).length, icon: Users },
          { label: t("Revenue, 30 days"), info: t("The total of completed visits over the last 30 days."), value: formatPrice(sumCompleted(items.filter((i) => i.startsAt >= monthAgo))), icon: Wallet },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <RevenueChartComponent data={revenueByDay(items, now, LOCALE_TAGS[locale])} />
        <TodayScheduleComponent items={today} showMaster moreHref="/dashboard/admin/calendar" />
      </div>
      <section className="space-y-3">
        <h2 className="font-semibold">{t("Need confirmation")}</h2>
        <DashboardAppointmentsComponent items={pending.slice(0, 5)} manage />
      </section>
    </>
  );
};

export default AdminOverviewComponent;
