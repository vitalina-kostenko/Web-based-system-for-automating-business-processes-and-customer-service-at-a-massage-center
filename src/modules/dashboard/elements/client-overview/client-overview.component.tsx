import type { FC } from "react";
import Link from "next/link";
import { Flame, CalendarCheck, CalendarDays, CircleCheck, Clock4, Gem, Wallet } from "lucide-react";
import { buildReminders, computeReliability, listAppointments, RELIABILITY_LABELS, splitByDay } from "@/entities/appointment";
import { getUserLoyalty } from "@/entities/loyalty";
import { getPreferences } from "@/entities/preference";
import { getHabitBoard } from "@/entities/habit";
import { getLayout, normalizeLayout } from "@/entities/dashboard-layout";
import { DashboardGridComponent } from "@/modules/dashboard/elements/dashboard-grid";
import { clientWidgetIds } from "@/features/customize-dashboard";
import { getBalance } from "@/entities/wallet";
import { type ISessionUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { StatsGridComponent } from "@/shared/components/stats-grid";
import { getT } from "@/shared/i18n/get-t.server";
import AfterCareComponent, { } from "@/modules/dashboard/elements/after-care/after-care.component";
import DashboardAppointmentsComponent, { } from "@/modules/dashboard/elements/dashboard-appointments/dashboard-appointments.component";
import DashboardGreetingComponent, { } from "@/modules/dashboard/elements/dashboard-greeting/dashboard-greeting.component";
import LoyaltyCardComponent, { } from "@/modules/dashboard/elements/loyalty-card/loyalty-card.component";
import NextVisitComponent, { } from "@/modules/dashboard/elements/next-visit/next-visit.component";
import RemindersComponent, { } from "@/modules/dashboard/elements/reminders/reminders.component";
import { Card } from "@/shared/ui";

// interface
interface IProps { user: ISessionUser }

// component
const ClientOverviewComponent: FC<Readonly<IProps>> = async (props) => {
  const { user } = props;
  const t = await getT();

  const [items, loyalty, preferences, balance] = await Promise.all([
    listAppointments({ userId: user.id }),
    getUserLoyalty(user.id),
    getPreferences(user.id),
    getBalance(user.id),
  ]);

  const reliability = computeReliability(items);
  const { upcoming } = splitByDay(items);
  const reminders = buildReminders({ visits: items, preferences });
  const habitsBoard = await getHabitBoard(user.id);
  const savedLayout = await getLayout(user.id);

  if (savedLayout && !savedLayout.order.includes("after-care")) {
    const at = savedLayout.order.indexOf("next-visit") + 1;
    savedLayout.order.splice(at, 0, "after-care");
  }

  const layout = normalizeLayout(savedLayout, clientWidgetIds);

  if (habitsBoard.habits.length && !habitsBoard.doneToday) {
    reminders.push({
      id: "habits",
      tone: "info",
      title: habitsBoard.streak ? t("{streak}-day streak: mark today's habits", { streak: habitsBoard.streak }) : t("Mark today's habits"),
      body: habitsBoard.next ? t("{amount} ₴ reward in {v2} d.", { amount: habitsBoard.next.amount, v2: habitsBoard.next.days - habitsBoard.streak }) : t("Keep the rhythm!"),
      href: "/dashboard/habits",
      action: t("Mark"),
    });
  }

  const completed = items.filter((i) => i.status === "completed");
  const lastDone = [...completed].sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0];

  // return
  return (
    <>
      <DashboardGreetingComponent
        name={user.name}
        subtitle={
          reliability.tier === "top"
            ? t("Top client: no no-shows or late cancellations. Thank you!")
            : t("Your space for rest and recovery")
        }
        actions={[
          { href: "/dashboard/calendar", label: t("Calendar"), icon: CalendarDays },
          { href: "/dashboard/appointments", label: t("My bookings"), icon: CalendarCheck },
        ]}
      />
      <DashboardGridComponent
        layout={layout}
        items={[
          { id: "reminders", title: t("Reminders"), size: "full", node: <RemindersComponent items={reminders} /> },
          {
            id: "next-visit",
            title: t("Next visit"),
            size: "full",
            node: upcoming[0] || !reminders.some((r) => r.id === "next-visit") ? <NextVisitComponent appointment={upcoming[0]} /> : null,
          },
          {
            id: "after-care",
            title: t("Aftercare tips"),
            size: "full",
            node: lastDone ? <AfterCareComponent name={user.name} serviceName={lastDone.serviceName} serviceId={lastDone.serviceId} /> : null,
          },
          {
            id: "stats",
            title: t("Metrics"),
            size: "full",
            node: (
              <StatsGridComponent
                stats={[
                  { label: t("Future bookings"), info: t("Confirmed and pending visits that have not taken place yet."), value: upcoming.length, icon: Clock4 },
                  { label: t("Completed visits"), info: t("Visits that took place. Your discount, bonuses and the option to leave a review depend on them."), value: completed.length, icon: CircleCheck },
                  {
                    label: t("Wallet"),
                    info: t("Bonus balance: you can pay for part of your bookings with it. It grows with habits, reviews and visits."),
                    value: formatPrice(balance),
                    icon: Wallet,
                    hint: t("Rating {score}: {v2}", { score: reliability.score, v2: t(RELIABILITY_LABELS[reliability.tier].title).toLowerCase() }),
                  },
                  { label: t("Discount"), info: t("A permanent discount depends on the number of completed visits: the more you come, the higher it is."), value: `${loyalty.discountPercent}%`, icon: Gem, hint: t("Level {tier}", { tier: loyalty.tier }), accent: true },
                ]}
              />
            ),
          },
          {
            id: "appointments",
            title: t("Upcoming bookings"),
            size: "half",
            node: (
              <section className="space-y-3">
                <h2 className="font-semibold">{t("Upcoming bookings")}</h2>
                <DashboardAppointmentsComponent items={upcoming.slice(0, 4)} />
              </section>
            ),
          },
          { id: "loyalty", title: t("Loyalty level"), size: "half", node: <LoyaltyCardComponent loyalty={loyalty} /> },
          {
            id: "habits",
            title: t("Habits and streak"),
            size: "half",
            node: (
              <Card as={Link} className="block space-y-2 hover:bg-soft" href="/dashboard/habits">
                <p className="flex items-center gap-2 font-semibold">
                  <Flame className="size-4 text-brand" /> {t("Habits")}</p>
                {habitsBoard.habits.length ? (
                  <>
                    <p className="text-3xl font-semibold">{habitsBoard.streak} <span className="text-base font-normal text-muted">{t("d. in a row")}</span></p>
                    <p className="text-sm text-muted">
                      {habitsBoard.doneToday ? t("Everything is marked today") : t("There is still something to mark today")}
                      {habitsBoard.next ? t("· {amount} ₴ reward in {v2} d.", { amount: habitsBoard.next.amount, v2: habitsBoard.next.days - habitsBoard.streak }) : ""}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted">{t("Add a habit (yoga, stretching, water) and earn rewards for your streak.")}</p>
                )}
              </Card>
            ),
          },
          {
            id: "wallet",
            title: t("Wallet"),
            size: "half",
            node: (
              <Card as={Link} className="block space-y-2 hover:bg-soft" href="/dashboard/wallet">
                <p className="flex items-center gap-2 font-semibold">
                  <Wallet className="size-4 text-brand" /> {t("Wallet")}</p>
                <p className="text-3xl font-semibold">{formatPrice(balance)}</p>
                <p className="text-sm text-muted">{t("Top up from 3000 ₴ and get a 5% bonus. Pay for sessions, packages and shop purchases.")}</p>
              </Card>
            ),
          },
        ]}
      />
    </>
  );
};

export default ClientOverviewComponent;
