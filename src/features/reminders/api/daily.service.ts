import { eq } from "drizzle-orm";
import { db, locations, masters } from "@/shared/lib/db";
import { listAppointments, planNextVisit } from "@/entities/appointment";
import { getPreferences } from "@/entities/preference";
import { listEnabledAutoBookings } from "@/entities/auto-booking";
import { notify } from "@/entities/notification";
import {
  bookReminderKey,
  claimReminder,
  getLink,
  googleCalendarUrl,
  listLinks,
  releaseReminder,
  unlinkUser,
  visitsToRemind,
  visitText,
} from "@/entities/telegram";
import { toDateKey } from "@/entities/appointment";
import { sendTelegram, type Sender } from "@/shared/lib/telegram/telegram.service";
import { siteConfig } from "@/shared/config/site.config";
import { runAutoBooking } from "./auto-booking.service";

export type DailySummary = { visitReminders: number; bookReminders: number; autoBooked: number; autoFailed: number; unlinked: number };

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "";

/** Надсилає з урахуванням дедуплікації: ключ резервується заздалегідь, а при невдалій відправці знімається. */
async function sendOnce(key: string, userId: string, chatId: string, text: string, send: Sender, summary: DailySummary) {
  if (!(await claimReminder(key))) return false;
  const result = await send(chatId, text);
  if (result.ok) return true;
  await releaseReminder(key);
  if (!result.ok && result.blocked) {
    await unlinkUser(userId);
    summary.unlinked += 1;
  }
  return false;
}

/** Щоденна робота: нагадування про візити, «час записатись» і автозапис. Викликається з cron. */
export async function runDaily(now = new Date(), send: Sender = sendTelegram): Promise<DailySummary> {
  const summary: DailySummary = { visitReminders: 0, bookReminders: 0, autoBooked: 0, autoFailed: 0, unlinked: 0 };

  // 1. Автозапис першим: щойно створені візити теж отримають нагадування.
  for (const row of await listEnabledAutoBookings()) {
    try {
      const outcome = await runAutoBooking(row, now);
      const link = await getLink(row.userId);
      if (outcome.status === "booked") {
        summary.autoBooked += 1;
        const when = outcome.startsAt.toLocaleString("uk-UA", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
        await notify(row.userId, "Автозапис: ви записані", `${outcome.serviceName}, ${when}, майстер ${outcome.masterName}`);
        if (link) await send(link.chatId, `Автозапис: записала вас на ${outcome.serviceName}\n${when}\nМайстер: ${outcome.masterName}\nСкасувати можна в кабінеті в розділі «Мої записи».`);
      } else if (outcome.status === "no_slot" || outcome.status === "failed") {
        summary.autoFailed += 1;
        const reason = outcome.status === "failed" ? outcome.reason : "немає вільних вікон біля бажаного часу";
        // Про невдачу повідомляємо раз на день, а не при кожній спробі.
        if (await claimReminder(`auto-fail:${row.userId}:${toDateKey(now)}`)) {
          await notify(row.userId, "Автозапис не спрацював", `Причина: ${reason}. Спробуємо ще раз завтра.`);
          if (link) await send(link.chatId, `Автозапис не спрацював: ${reason}. Спробую ще раз завтра.`);
        }
      }
    } catch (error) {
      console.error("[auto-booking] failed", row.userId, error);
      summary.autoFailed += 1;
    }
  }

  // 2. Telegram-нагадування.
  const autoUsers = new Set((await listEnabledAutoBookings()).map((r) => r.userId));
  for (const link of await listLinks()) {
    const visits = await listAppointments({ userId: link.userId });
    if (link.remindVisits) {
      const due = visitsToRemind(visits, now, new Set());
      for (const visit of due) {
        const [row] = await db
          .select({ master: masters.name, city: locations.city })
          .from(masters)
          .leftJoin(locations, eq(locations.id, masters.locationId))
          .where(eq(masters.id, visit.masterId));
        const calendar = googleCalendarUrl({
          title: `${visit.serviceName} · ${siteConfig.name}`,
          startsAt: visit.startsAt,
          endsAt: visit.endsAt,
          details: `Майстер: ${row?.master ?? ""}`,
          location: row?.city ?? undefined,
        });
        const text = `${visitText({ serviceName: visit.serviceName, startsAt: visit.startsAt, master: row?.master }, calendar)}\nПерегляд: ${appUrl()}/dashboard/appointments`;
        if (await sendOnce(`visit:${visit.id}`, link.userId, link.chatId, text, send, summary)) summary.visitReminders += 1;
      }
    }
    if (link.remindToBook) {
      const prefs = await getPreferences(link.userId);
      if (!prefs) continue;
      const plan = planNextVisit(visits, prefs.frequencyDays, now);
      const reminder = bookReminderKey({
        userId: link.userId,
        daysLeft: plan.daysLeft,
        hasUpcoming: Boolean(plan.upcoming),
        autoEnabled: autoUsers.has(link.userId),
        dueKey: toDateKey(plan.dueDate),
      });
      if (!reminder) continue;
      const text =
        reminder.kind === "soon"
          ? `Скоро час для масажу: рекомендована дата ${plan.dueDate.toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}. Запишіться заздалегідь, поки є вільні вікна: ${appUrl()}/dashboard/book`
          : `Час записатись на масаж. Регулярність дає результат: ${appUrl()}/dashboard/book`;
      if (await sendOnce(reminder.key, link.userId, link.chatId, text, send, summary)) summary.bookReminders += 1;
    }
  }
  return summary;
}

