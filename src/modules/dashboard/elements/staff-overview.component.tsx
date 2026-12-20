import { CalendarCheck, CalendarClock, Hourglass, Users, Wallet } from "lucide-react";
import { listAppointments, splitByDay, summarizeClients } from "@/entities/appointment";
import { getMasterByUserId } from "@/entities/master";
import { getClientRatingSummaries } from "@/entities/client-rating";
import { type ISessionUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { StatsGridComponent } from "@/shared/components";
import { getT } from "@/shared/i18n/get-t.server";
import DashboardAppointmentsComponent, { } from "@/modules/dashboard/elements/dashboard-appointments.component";
import DashboardGreetingComponent, { } from "@/modules/dashboard/elements/dashboard-greeting.component";
import TodayScheduleComponent, { } from "@/modules/dashboard/elements/today-schedule.component";
import { sumCompleted } from "@/modules/dashboard/dashboard.util";

// interface
interface IProps { user: ISessionUser }

// component
async function StaffOverviewComponent({ user }: IProps) {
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
        subtitle={master ? `${master.name} · ${t(master.specialty)}` : t("Акаунт ще не прив'язаний до майстра - зверніться до власника")}
        actions={[
          { href: "/dashboard/staff/clients", label: t("Мої клієнти"), icon: Users },
          { href: "/dashboard/staff/appointments", label: t("Мої сеанси"), icon: CalendarCheck, primary: true },
        ]}
      />
      <StatsGridComponent
        stats={[
          { label: t("Сьогодні"), info: t("Скільки сеансів у вашому розкладі на сьогодні."), value: today.length, icon: CalendarClock, hint: t("сеансів у розкладі"), accent: true },
          { label: t("Чекають підтвердження"), info: t("Записи, які клієнт створив, але ще ніхто не підтвердив. Підтвердіть їх або запропонуйте інший час."), value: pending.length, icon: Hourglass },
          { label: t("Клієнтів"), info: t("Унікальні клієнти, які коли-небудь записувались."), value: summarizeClients(items).length, icon: Users },
          { label: t("Виконано на суму"), info: t("Сума за всіма завершеними сеансами."), value: formatPrice(sumCompleted(items)), icon: Wallet },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <TodayScheduleComponent items={today} moreHref="/dashboard/staff/appointments" />
        <section className="space-y-3">
          <h2 className="font-semibold">{pending.length ? t("Потребують підтвердження") : t("Найближчі сеанси")}</h2>
          <DashboardAppointmentsComponent items={(pending.length ? pending : upcoming).slice(0, 4)} manage clientRatings={await getClientRatingSummaries(items.map((i) => i.clientId))} />
        </section>
      </div>
    </>
  );
}

export default StaffOverviewComponent;
