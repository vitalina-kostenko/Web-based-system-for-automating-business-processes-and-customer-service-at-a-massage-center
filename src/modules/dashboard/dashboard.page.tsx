import Link from "next/link";
import { Flame, CalendarCheck, CalendarClock, CalendarDays, MessagesSquare, CircleCheck, Clock4, Gem, Hourglass, UserPlus, Users, Wallet } from "lucide-react";
import { buildReminders, computeReliability, listAppointments, reliabilityLabels, splitByDay, summarizeClients, type AppointmentView } from "@/entities/appointment";
import { getUserLoyalty } from "@/entities/loyalty";
import { getMasterByUserId } from "@/entities/master";
import { getPreferences } from "@/entities/preference";
import { getHabitBoard } from "@/entities/habit";
import { listConversations, listMessages } from "@/entities/chat";
import { getLayout, normalizeLayout } from "@/entities/dashboard-layout";
import { clientWidgetIds, DashboardGrid } from "@/features/customize-dashboard";
import { getClientRatingSummaries } from "@/entities/client-rating";
import { getBalance } from "@/entities/wallet";
import { requireUser, type SessionUser } from "@/shared/services/auth/session.service";
import { db, user as userTable } from "@/shared/models";
import { eq } from "drizzle-orm";
import { formatPrice } from "@/shared/utils/format.util";
import { AppointmentsList } from "@/widgets/appointments-list";
import { DashboardHeader } from "@/widgets/dashboard-header";
import { LoyaltyCard } from "@/widgets/loyalty-card";
import { NextVisit } from "@/widgets/next-visit";
import { Reminders } from "@/widgets/reminders";
import { RevenueChart } from "@/widgets/revenue-chart";
import { SupportInbox } from "@/widgets/support-inbox";
import { AutoRefresh } from "@/shared/ui";
import { StatsGrid } from "@/widgets/stats-grid";
import { TodaySchedule } from "@/widgets/today-schedule";
import { getT } from "@/shared/i18n/get-t.server";

function revenueByDay(items: AppointmentView[], now: Date) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setDate(now.getDate() - (6 - index));
    const value = items
      .filter((i) => i.status === "completed" && i.startsAt.toDateString() === day.toDateString())
      .reduce((sum, i) => sum + i.price, 0);
    return { label: day.toLocaleDateString("uk-UA", { weekday: "short" }), value };
  });
}

function sumCompleted(items: AppointmentView[]) {
  return items.filter((i) => i.status === "completed").reduce((sum, i) => sum + i.price, 0);
}

async function SupportOverview({ user }: { user: SessionUser }) {
  const t = await getT();
  const conversations = await listConversations({ id: user.id, role: "support" });
  const waiting = conversations.filter((c) => c.unread > 0);
  const queue = [...conversations].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0)).slice(0, 6);
  const items = await Promise.all(
    queue.map(async (c) => {
      const last = (await listMessages(c.id)).at(-1);
      return { id: c.id, clientName: c.clientName, unread: c.unread, preview: last ? `${last.senderRole === "support" || last.senderRole === "admin" ? "Ви: " : ""}${last.body}` : "", at: last?.createdAt ?? null };
    }),
  );
  // return
  return (
    <>
      <AutoRefresh seconds={20} />
      <DashboardHeader
        name={user.name}
        subtitle={t("Допомагайте клієнтам обрати процедуру, майстра й пакет")}
        actions={[{ href: "/dashboard/messages", label: "Звернення", icon: MessagesSquare, primary: true }]}
      />
      <StatsGrid
        stats={[
          { label: "Чекають відповіді", info: "Діалоги, де клієнт написав, а ви ще не прочитали повідомлення. Відповідайте першими на ці звернення.", value: waiting.length, icon: Hourglass, accent: waiting.length > 0 },
          { label: "Усього звернень", info: "Скільки клієнтів коли-небудь писало в підтримку.", value: conversations.length, icon: MessagesSquare },
          { label: "Непрочитаних повідомлень", info: "Загальна кількість нових повідомлень у всіх діалогах.", value: conversations.reduce((s, c) => s + c.unread, 0), icon: Clock4 },
          { label: "Сьогодні нових", info: "Нові діалоги, які клієнти відкрили сьогодні.", value: conversations.filter((c) => c.createdAt.toDateString() === new Date().toDateString()).length, icon: UserPlus },
        ]}
      />
      <SupportInbox items={items} />
    </>
  );
}

async function hasTwoFactor(userId: string) {
  const [row] = await db.select({ enabled: userTable.twoFactorEnabled }).from(userTable).where(eq(userTable.id, userId));
  return Boolean(row?.enabled);
}

async function ClientOverview({ user }: { user: SessionUser }) {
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
  const layout = normalizeLayout(await getLayout(user.id), clientWidgetIds);
  if (habitsBoard.habits.length && !habitsBoard.doneToday) {
    reminders.push({
      id: "habits",
      tone: "info",
      title: habitsBoard.streak ? `Серія ${habitsBoard.streak} дн.: відмітьте звички за сьогодні` : "Відмітьте звички за сьогодні",
      body: habitsBoard.next ? `До нагороди ${habitsBoard.next.amount} ₴ лишилось ${habitsBoard.next.days - habitsBoard.streak} дн.` : "Тримайте ритм!",
      href: "/dashboard/habits",
      action: "Відмітити",
    });
  }
  const completed = items.filter((i) => i.status === "completed");
  // return
  return (
    <>
      <DashboardHeader
        name={user.name}
        subtitle={
          reliability.tier === "top"
            ? "Топ-клієнт: жодної неявки чи пізнього скасування. Дякуємо!"
            : "Ваш простір для відпочинку та відновлення"
        }
        actions={[
          { href: "/dashboard/calendar", label: "Календар", icon: CalendarDays },
          { href: "/dashboard/appointments", label: "Мої записи", icon: CalendarCheck },
        ]}
      />
      <DashboardGrid
        layout={layout}
        items={[
          { id: "reminders", title: "Нагадування", size: "full", node: <Reminders items={reminders} /> },
          {
            id: "next-visit",
            title: "Наступний візит",
            size: "full",
            node: upcoming[0] || !reminders.some((r) => r.id === "next-visit") ? <NextVisit appointment={upcoming[0]} /> : null,
          },
          {
            id: "stats",
            title: "Показники",
            size: "full",
            node: (
              <StatsGrid
                stats={[
                  { label: "Майбутні записи", info: "Підтверджені та очікуючі візити, які ще не відбулися.", value: upcoming.length, icon: Clock4 },
                  { label: "Завершені візити", info: "Візити, що відбулися. Від них залежать знижка, бонуси та можливість залишити відгук.", value: completed.length, icon: CircleCheck },
                  {
                    label: "Гаманець",
                    info: "Бонусний баланс: ним можна оплатити частину записів. Поповнюється за звички, відгуки й візити.",
                    value: formatPrice(balance),
                    icon: Wallet,
                    hint: `Рейтинг ${reliability.score}: ${reliabilityLabels[reliability.tier].title.toLowerCase()}`,
                  },
                  { label: "Знижка", info: "Постійна знижка залежить від кількості завершених візитів: що більше ходите, то вона вища.", value: `${loyalty.discountPercent}%`, icon: Gem, hint: `Рівень ${loyalty.tier}`, accent: true },
                ]}
              />
            ),
          },
          {
            id: "appointments",
            title: "Найближчі записи",
            size: "half",
            node: (
              <section className="space-y-3">
                <h2 className="font-semibold">{t("Найближчі записи")}</h2>
                <AppointmentsList items={upcoming.slice(0, 4)} />
              </section>
            ),
          },
          { id: "loyalty", title: "Рівень лояльності", size: "half", node: <LoyaltyCard loyalty={loyalty} /> },
          {
            id: "habits",
            title: "Звички й серія",
            size: "half",
            node: (
              <Link href="/dashboard/habits" className="card block space-y-2 hover:bg-soft">
                <p className="flex items-center gap-2 font-semibold">
                  <Flame className="size-4 text-brand" /> {t("Звички")}</p>
                {habitsBoard.habits.length ? (
                  <>
                    <p className="text-3xl font-semibold">{habitsBoard.streak} <span className="text-base font-normal text-muted">{t("дн. поспіль")}</span></p>
                    <p className="text-sm text-muted">
                      {habitsBoard.doneToday ? "Сьогодні все відмічено" : "Сьогодні ще є що відмітити"}
                      {habitsBoard.next ? ` · до нагороди ${habitsBoard.next.amount} ₴ лишилось ${habitsBoard.next.days - habitsBoard.streak} дн.` : ""}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted">{t("Додайте звичку (йога, розтяжка, вода) і отримуйте нагороди за серію.")}</p>
                )}
              </Link>
            ),
          },
          {
            id: "wallet",
            title: "Гаманець",
            size: "half",
            node: (
              <Link href="/dashboard/wallet" className="card block space-y-2 hover:bg-soft">
                <p className="flex items-center gap-2 font-semibold">
                  <Wallet className="size-4 text-brand" /> {t("Гаманець")}</p>
                <p className="text-3xl font-semibold">{formatPrice(balance)}</p>
                <p className="text-sm text-muted">{t("Поповніть від 3000 ₴ і отримайте бонус 5%. Оплачуйте сеанси, пакети й покупки в магазині.")}</p>
              </Link>
            ),
          },
        ]}
      />
    </>
  );
}

async function StaffOverview({ user }: { user: SessionUser }) {
  const master = await getMasterByUserId(user.id);
  const items = master ? await listAppointments({ masterId: master.id }) : [];
  const { today, upcoming } = splitByDay(items);
  const pending = items.filter((i) => i.status === "pending" && i.startsAt > new Date());
  // return
  return (
    <>
      <DashboardHeader
        name={user.name}
        subtitle={master ? `${master.name} · ${master.specialty}` : "Акаунт ще не прив'язаний до майстра — зверніться до власника"}
        actions={[
          { href: "/dashboard/staff/clients", label: "Мої клієнти", icon: Users },
          { href: "/dashboard/staff/appointments", label: "Мої сеанси", icon: CalendarCheck, primary: true },
        ]}
      />
      <StatsGrid
        stats={[
          { label: "Сьогодні", info: "Скільки сеансів у вашому розкладі на сьогодні.", value: today.length, icon: CalendarClock, hint: "сеансів у розкладі", accent: true },
          { label: "Чекають підтвердження", info: "Записи, які клієнт створив, але ще ніхто не підтвердив. Підтвердіть їх або запропонуйте інший час.", value: pending.length, icon: Hourglass },
          { label: "Клієнтів", info: "Унікальні клієнти, які коли-небудь записувались.", value: summarizeClients(items).length, icon: Users },
          { label: "Виконано на суму", info: "Сума за всіма завершеними сеансами.", value: formatPrice(sumCompleted(items)), icon: Wallet },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <TodaySchedule items={today} moreHref="/dashboard/staff/appointments" />
        <section className="space-y-3">
          <h2 className="font-semibold">{pending.length ? "Потребують підтвердження" : "Найближчі сеанси"}</h2>
          <AppointmentsList items={(pending.length ? pending : upcoming).slice(0, 4)} manage clientRatings={await getClientRatingSummaries(items.map((i) => i.clientId))} />
        </section>
      </div>
    </>
  );
}

async function AdminOverview({ user }: { user: SessionUser }) {
  const t = await getT();
  const items = await listAppointments();
  const now = new Date();
  const { today } = splitByDay(items, now);
  const pending = items.filter((i) => i.status === "pending" && i.startsAt > now);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  // return
  return (
    <>
      <DashboardHeader
        name={user.name}
        subtitle={t("Стан центру на сьогодні")}
        actions={[
          { href: "/dashboard/admin/team", label: "Команда", icon: UserPlus },
          { href: "/dashboard/admin/calendar", label: "Календар", icon: CalendarClock, primary: true },
        ]}
      />
      <StatsGrid
        stats={[
          { label: "Записів сьогодні", info: "Усі записи на сьогоднішній день по всіх майстрах.", value: today.length, icon: CalendarClock, accent: true },
          { label: "Чекають підтвердження", info: "Записи, які клієнт створив, але ще ніхто не підтвердив. Підтвердіть їх або запропонуйте інший час.", value: pending.length, icon: Hourglass },
          { label: "Клієнтів", info: "Унікальні клієнти, які коли-небудь записувались.", value: summarizeClients(items).length, icon: Users },
          { label: "Дохід за 30 днів", info: "Сума завершених візитів за останні 30 днів.", value: formatPrice(sumCompleted(items.filter((i) => i.startsAt >= monthAgo))), icon: Wallet },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <RevenueChart data={revenueByDay(items, now)} />
        <TodaySchedule items={today} showMaster moreHref="/dashboard/admin/calendar" />
      </div>
      <section className="space-y-3">
        <h2 className="font-semibold">{t("Потребують підтвердження")}</h2>
        <AppointmentsList items={pending.slice(0, 5)} manage />
      </section>
    </>
  );
}

// component
export async function DashboardPage() {
  const user = await requireUser();
  const needs2fa = user.role !== "client" && !(await hasTwoFactor(user.id));
  // return
  return (
    <div className="space-y-6">
      {needs2fa && (
        <Reminders
          items={[
            {
              id: "2fa",
              tone: "warn",
              title: "Увімкніть двофакторну автентифікацію",
              body: "Ви бачите дані клієнтів, тож вхід лише за паролем ризикований. Налаштування займе 2 хвилини.",
              href: "/dashboard/profile",
              action: "Увімкнути",
            },
          ]}
        />
      )}
      {user.role === "admin" ? (
        <AdminOverview user={user} />
      ) : user.role === "staff" ? (
        <StaffOverview user={user} />
      ) : user.role === "support" ? (
        <SupportOverview user={user} />
      ) : (
        <ClientOverview user={user} />
      )}
    </div>
  );
}
