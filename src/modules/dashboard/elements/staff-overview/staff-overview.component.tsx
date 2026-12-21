import type { FC } from "react";
import { CalendarCheck, CalendarClock, Hourglass, Users, Wallet } from "lucide-react";
import { listAppointments, splitByDay, summarizeClients } from "@/entities/appointment";
import { getMasterByUserId } from "@/entities/master";
import { getClientRatingSummaries } from "@/entities/client-rating";
import { type ISessionUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { StatsGridComponent } from "@/shared/components/stats-grid";
import { getT } from "@/shared/i18n/get-t.server";
import DashboardAppointmentsComponent, { } from "@/modules/dashboard/elements/dashboard-appointments/dashboard-appointments.component";
import DashboardGreetingComponent, { } from "@/modules/dashboard/elements/dashboard-greeting/dashboard-greeting.component";
import TodayScheduleComponent, { } from "@/modules/dashboard/elements/today-schedule/today-schedule.component";
import { sumCompleted } from "@/modules/dashboard/dashboard.util";

// interface
interface IProps { user: ISessionUser }

// component
const StaffOverviewComponent: FC<Readonly<IProps>> = async (props) => {
  const { user } = props;
  const t = await getT();
  const master = await getMasterByUserId(user.id);
  const items = master ? await listAppointments({ masterId: master.id }) : [];
  const { today, upcoming } = splitByDay(items);
  const pending = items.filter((i) => i.status === "pending" && i.startsAt > new Date());

  // return
  return (
    <>
      <DashboardGreetingComponent
        name={user.name}
        subtitle={master ? `${master.name} · ${t(master.specialty)}` : t("Your account is not linked to a master yet: contact the owner")}
        actions={[
          { href: "/dashboard/staff/clients", label: t("My clients"), icon: Users },
          { href: "/dashboard/staff/appointments", label: t("My sessions"), icon: CalendarCheck, primary: true },
        ]}
      />
      <StatsGridComponent
        stats={[
          { label: t("Today"), info: t("How many sessions are in your schedule today."), value: today.length, icon: CalendarClock, hint: t("sessions scheduled"), accent: true },
          { label: t("Awaiting confirmation"), info: t("Bookings that a client created but nobody has confirmed yet. Confirm them or suggest another time."), value: pending.length, icon: Hourglass },
          { label: t("Clients (count)"), info: t("Unique clients who have ever booked."), value: summarizeClients(items).length, icon: Users },
          { label: t("Completed for"), info: t("The total of all completed sessions."), value: formatPrice(sumCompleted(items)), icon: Wallet },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <TodayScheduleComponent items={today} moreHref="/dashboard/staff/appointments" />
        <section className="space-y-3">
          <h2 className="font-semibold">{pending.length ? t("Need confirmation") : t("Upcoming sessions")}</h2>
          <DashboardAppointmentsComponent items={(pending.length ? pending : upcoming).slice(0, 4)} manage clientRatings={await getClientRatingSummaries(items.map((i) => i.clientId))} />
        </section>
      </div>
    </>
  );
};

export default StaffOverviewComponent;
