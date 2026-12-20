import { CalendarClock, Hourglass, UserPlus, Users, Wallet } from "lucide-react";
import { listAppointments, splitByDay, summarizeClients } from "@/entities/appointment";
import { type SessionUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { StatsGrid } from "@/shared/components";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";
import { DashboardAppointments } from "./dashboard-appointments.component";
import { DashboardGreeting } from "./dashboard-greeting.component";
import { RevenueChart } from "./revenue-chart.component";
import { TodaySchedule } from "./today-schedule.component";
import { revenueByDay, sumCompleted } from "../dashboard.util";

// component
export async function AdminOverview({ user }: { user: SessionUser }) {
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
      <DashboardGreeting
        name={user.name}
        subtitle={t("Стан центру на сьогодні")}
        actions={[
          { href: "/dashboard/admin/team", label: t("Команда"), icon: UserPlus },
          { href: "/dashboard/admin/calendar", label: t("Календар"), icon: CalendarClock, primary: true },
        ]}
      />
      <StatsGrid
        stats={[
          { label: t("Записів сьогодні"), info: t("Усі записи на сьогоднішній день по всіх майстрах."), value: today.length, icon: CalendarClock, accent: true },
          { label: t("Чекають підтвердження"), info: t("Записи, які клієнт створив, але ще ніхто не підтвердив. Підтвердіть їх або запропонуйте інший час."), value: pending.length, icon: Hourglass },
          { label: t("Клієнтів"), info: t("Унікальні клієнти, які коли-небудь записувались."), value: summarizeClients(items).length, icon: Users },
          { label: t("Дохід за 30 днів"), info: t("Сума завершених візитів за останні 30 днів."), value: formatPrice(sumCompleted(items.filter((i) => i.startsAt >= monthAgo))), icon: Wallet },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <RevenueChart data={revenueByDay(items, now, localeTags[locale])} />
        <TodaySchedule items={today} showMaster moreHref="/dashboard/admin/calendar" />
      </div>
      <section className="space-y-3">
        <h2 className="font-semibold">{t("Потребують підтвердження")}</h2>
        <DashboardAppointments items={pending.slice(0, 5)} manage />
      </section>
    </>
  );
}
