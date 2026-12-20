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
import { AfterCare } from "@/widgets/after-care";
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
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";

function revenueByDay(items: AppointmentView[], now: Date, tag: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setDate(now.getDate() - (6 - index));
    const value = items
      .filter((i) => i.status === "completed" && i.startsAt.toDateString() === day.toDateString())
      .reduce((sum, i) => sum + i.price, 0);
    return { label: day.toLocaleDateString(tag, { weekday: "short" }), value };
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
      return { id: c.id, clientName: c.clientName, unread: c.unread, preview: last ? t("{v1}{body}", { v1: last.senderRole === "support" || last.senderRole === "admin" ? "Ви: " : "", body: last.body }) : "", at: last?.createdAt ?? null };
    }),
  );
  // return
  return (
    <>
      <AutoRefresh seconds={20} />
      <DashboardHeader
        name={user.name}
        subtitle={t("Допомагайте клієнтам обрати процедуру, майстра й пакет")}
        actions={[{ href: "/dashboard/messages", label: t("Звернення"), icon: MessagesSquare, primary: true }]}
      />
      <StatsGrid
        stats={[
          { label: t("Чекають відповіді"), info: t("Діалоги, де клієнт написав, а ви ще не прочитали повідомлення. Відповідайте першими на ці звернення."), value: waiting.length, icon: Hourglass, accent: waiting.length > 0 },
          { label: t("Усього звернень"), info: t("Скільки клієнтів коли-небудь писало в підтримку."), value: conversations.length, icon: MessagesSquare },
          { label: t("Непрочитаних повідомлень"), info: t("Загальна кількість нових повідомлень у всіх діалогах."), value: conversations.reduce((s, c) => s + c.unread, 0), icon: Clock4 },
          { label: t("Сьогодні нових"), info: t("Нові діалоги, які клієнти відкрили сьогодні."), value: conversations.filter((c) => c.createdAt.toDateString() === new Date().toDateString()).length, icon: UserPlus },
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
  const savedLayout = await getLayout(user.id);
  // Layouts saved before a widget existed would push it to the very end; show the aftercare tips right after the next visit instead.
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
      <DashboardHeader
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
      <DashboardGrid
        layout={layout}
        items={[
          { id: "reminders", title: t("Нагадування"), size: "full", node: <Reminders items={reminders} /> },
          {
            id: "next-visit",
            title: t("Наступний візит"),
            size: "full",
            node: upcoming[0] || !reminders.some((r) => r.id === "next-visit") ? <NextVisit appointment={upcoming[0]} /> : null,
          },
          {
            id: "after-care",
            title: t("Поради після масажу"),
            size: "full",
            node: lastDone ? <AfterCare name={user.name} serviceName={lastDone.serviceName} serviceId={lastDone.serviceId} /> : null,
          },
          {
            id: "stats",
            title: t("Показники"),
            size: "full",
            node: (
              <StatsGrid
                stats={[
                  { label: t("Майбутні записи"), info: t("Підтверджені та очікуючі візити, які ще не відбулися."), value: upcoming.length, icon: Clock4 },
                  { label: t("Завершені візити"), info: t("Візити, що відбулися. Від них залежать знижка, бонуси та можливість залишити відгук."), value: completed.length, icon: CircleCheck },
                  {
                    label: t("Гаманець"),
                    info: t("Бонусний баланс: ним можна оплатити частину записів. Поповнюється за звички, відгуки й візити."),
                    value: formatPrice(balance),
                    icon: Wallet,
                    hint: t("Рейтинг {score}: {v2}", { score: reliability.score, v2: t(reliabilityLabels[reliability.tier].title).toLowerCase() }),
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
                <AppointmentsList items={upcoming.slice(0, 4)} />
              </section>
            ),
          },
          { id: "loyalty", title: t("Рівень лояльності"), size: "half", node: <LoyaltyCard loyalty={loyalty} /> },
          {
            id: "habits",
            title: t("Звички й серія"),
            size: "half",
            node: (
              <Link href="/dashboard/habits" className="card block space-y-2 hover:bg-soft">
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
              </Link>
            ),
          },
          {
            id: "wallet",
            title: t("Гаманець"),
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
  const t = await getT();
  const master = await getMasterByUserId(user.id);
  const items = master ? await listAppointments({ masterId: master.id }) : [];
  const { today, upcoming } = splitByDay(items);
  const pending = items.filter((i) => i.status === "pending" && i.startsAt > new Date());
  // return
  return (
    <>
      <DashboardHeader
        name={user.name}
        subtitle={master ? `${master.name} · ${t(master.specialty)}` : t("Акаунт ще не прив'язаний до майстра - зверніться до власника")}
        actions={[
          { href: "/dashboard/staff/clients", label: t("Мої клієнти"), icon: Users },
          { href: "/dashboard/staff/appointments", label: t("Мої сеанси"), icon: CalendarCheck, primary: true },
        ]}
      />
      <StatsGrid
        stats={[
          { label: t("Сьогодні"), info: t("Скільки сеансів у вашому розкладі на сьогодні."), value: today.length, icon: CalendarClock, hint: t("сеансів у розкладі"), accent: true },
          { label: t("Чекають підтвердження"), info: t("Записи, які клієнт створив, але ще ніхто не підтвердив. Підтвердіть їх або запропонуйте інший час."), value: pending.length, icon: Hourglass },
          { label: t("Клієнтів"), info: t("Унікальні клієнти, які коли-небудь записувались."), value: summarizeClients(items).length, icon: Users },
          { label: t("Виконано на суму"), info: t("Сума за всіма завершеними сеансами."), value: formatPrice(sumCompleted(items)), icon: Wallet },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <TodaySchedule items={today} moreHref="/dashboard/staff/appointments" />
        <section className="space-y-3">
          <h2 className="font-semibold">{pending.length ? t("Потребують підтвердження") : t("Найближчі сеанси")}</h2>
          <AppointmentsList items={(pending.length ? pending : upcoming).slice(0, 4)} manage clientRatings={await getClientRatingSummaries(items.map((i) => i.clientId))} />
        </section>
      </div>
    </>
  );
}

async function AdminOverview({ user }: { user: SessionUser }) {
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
      <DashboardHeader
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
        <AppointmentsList items={pending.slice(0, 5)} manage />
      </section>
    </>
  );
}

// component
export async function DashboardPage() {
  const t = await getT();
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
              title: t("Увімкніть двофакторну автентифікацію"),
              body: t("Ви бачите дані клієнтів, тож вхід лише за паролем ризикований. Налаштування займе 2 хвилини."),
              href: "/dashboard/profile",
              action: t("Увімкнути"),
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
