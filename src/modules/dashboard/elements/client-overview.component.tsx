import Link from "next/link";
import { Flame, CalendarCheck, CalendarDays, CircleCheck, Clock4, Gem, Wallet } from "lucide-react";
import { buildReminders, computeReliability, listAppointments, RELIABILITY_LABELS, splitByDay } from "@/entities/appointment";
import { getUserLoyalty } from "@/entities/loyalty";
import { getPreferences } from "@/entities/preference";
import { getHabitBoard } from "@/entities/habit";
import { getLayout, normalizeLayout } from "@/entities/dashboard-layout";
import { clientWidgetIds, DashboardGridComponent } from "@/features/customize-dashboard";
import { getBalance } from "@/entities/wallet";
import { type ISessionUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { StatsGridComponent } from "@/shared/components";
import { getT } from "@/shared/i18n/get-t.server";
import AfterCareComponent, { } from "@/modules/dashboard/elements/after-care.component";
import DashboardAppointmentsComponent, { } from "@/modules/dashboard/elements/dashboard-appointments.component";
import DashboardGreetingComponent, { } from "@/modules/dashboard/elements/dashboard-greeting.component";
import LoyaltyCardComponent, { } from "@/modules/dashboard/elements/loyalty-card.component";
import NextVisitComponent, { } from "@/modules/dashboard/elements/next-visit.component";
import RemindersComponent, { } from "@/modules/dashboard/elements/reminders.component";
import { Card } from "@/shared/ui";

// interface
interface IProps { user: ISessionUser }

// component
async function ClientOverviewComponent({ user }: IProps) {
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
      title: habitsBoard.streak ? t("Серія {streak} дн.: відмітьте звички за сьогодні", { streak: habitsBoard.streak }) : t("Відмітьте звички за сьогодні"),
      body: habitsBoard.next ? t("До нагороди {amount} ₴ лишилось {v2} дн.", { amount: habitsBoard.next.amount, v2: habitsBoard.next.days - habitsBoard.streak }) : t("Тримайте ритм!"),
      href: "/dashboard/habits",
      action: t("Відмітити"),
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
            ? t("Топ-клієнт: жодної неявки чи пізнього скасування. Дякуємо!")
            : t("Ваш простір для відпочинку та відновлення")
        }
        actions={[
          { href: "/dashboard/calendar", label: t("Календар"), icon: CalendarDays },
          { href: "/dashboard/appointments", label: t("Мої записи"), icon: CalendarCheck },
        ]}
      />
      <DashboardGridComponent
        layout={layout}
        items={[
          { id: "reminders", title: t("Нагадування"), size: "full", node: <RemindersComponent items={reminders} /> },
          {
            id: "next-visit",
            title: t("Наступний візит"),
            size: "full",
            node: upcoming[0] || !reminders.some((r) => r.id === "next-visit") ? <NextVisitComponent appointment={upcoming[0]} /> : null,
          },
          {
            id: "after-care",
            title: t("Поради після масажу"),
            size: "full",
            node: lastDone ? <AfterCareComponent name={user.name} serviceName={lastDone.serviceName} serviceId={lastDone.serviceId} /> : null,
          },
          {
            id: "stats",
            title: t("Показники"),
            size: "full",
            node: (
              <StatsGridComponent
                stats={[
                  { label: t("Майбутні записи"), info: t("Підтверджені та очікуючі візити, які ще не відбулися."), value: upcoming.length, icon: Clock4 },
                  { label: t("Завершені візити"), info: t("Візити, що відбулися. Від них залежать знижка, бонуси та можливість залишити відгук."), value: completed.length, icon: CircleCheck },
                  {
                    label: t("Гаманець"),
                    info: t("Бонусний баланс: ним можна оплатити частину записів. Поповнюється за звички, відгуки й візити."),
                    value: formatPrice(balance),
                    icon: Wallet,
                    hint: t("Рейтинг {score}: {v2}", { score: reliability.score, v2: t(RELIABILITY_LABELS[reliability.tier].title).toLowerCase() }),
                  },
                  { label: t("Знижка"), info: t("Постійна знижка залежить від кількості завершених візитів: що більше ходите, то вона вища."), value: `${loyalty.discountPercent}%`, icon: Gem, hint: t("Рівень {tier}", { tier: loyalty.tier }), accent: true },
                ]}
              />
            ),
          },
          {
            id: "appointments",
            title: t("Найближчі записи"),
            size: "half",
            node: (
              <section className="space-y-3">
                <h2 className="font-semibold">{t("Найближчі записи")}</h2>
                <DashboardAppointmentsComponent items={upcoming.slice(0, 4)} />
              </section>
            ),
          },
          { id: "loyalty", title: t("Рівень лояльності"), size: "half", node: <LoyaltyCardComponent loyalty={loyalty} /> },
          {
            id: "habits",
            title: t("Звички й серія"),
            size: "half",
            node: (
              <Card as={Link} className="block space-y-2 hover:bg-soft" href="/dashboard/habits">
                <p className="flex items-center gap-2 font-semibold">
                  <Flame className="size-4 text-brand" /> {t("Звички")}</p>
                {habitsBoard.habits.length ? (
                  <>
                    <p className="text-3xl font-semibold">{habitsBoard.streak} <span className="text-base font-normal text-muted">{t("дн. поспіль")}</span></p>
                    <p className="text-sm text-muted">
                      {habitsBoard.doneToday ? t("Сьогодні все відмічено") : t("Сьогодні ще є що відмітити")}
                      {habitsBoard.next ? t(" · до нагороди {amount} ₴ лишилось {v2} дн.", { amount: habitsBoard.next.amount, v2: habitsBoard.next.days - habitsBoard.streak }) : ""}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted">{t("Додайте звичку (йога, розтяжка, вода) і отримуйте нагороди за серію.")}</p>
                )}
              </Card>
            ),
          },
          {
            id: "wallet",
            title: t("Гаманець"),
            size: "half",
            node: (
              <Card as={Link} className="block space-y-2 hover:bg-soft" href="/dashboard/wallet">
                <p className="flex items-center gap-2 font-semibold">
                  <Wallet className="size-4 text-brand" /> {t("Гаманець")}</p>
                <p className="text-3xl font-semibold">{formatPrice(balance)}</p>
                <p className="text-sm text-muted">{t("Поповніть від 3000 ₴ і отримайте бонус 5%. Оплачуйте сеанси, пакети й покупки в магазині.")}</p>
              </Card>
            ),
          },
        ]}
      />
    </>
  );
}

export default ClientOverviewComponent;
