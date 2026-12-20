import { eq } from "drizzle-orm";
import { db, locations, masters } from "@/shared/models";
import { listAppointments, planNextVisit } from "@/entities/appointment";
import { getPreferences } from "@/entities/preference";
import { listEnabledAutoBookings } from "@/entities/auto-booking";
import { notify } from "@/entities/notification";
import {
  bookReminderKey,
  claimReminder,
  googleCalendarUrl,
  listLinks,
  releaseReminder,
  unlinkUser,
  visitsToRemind,
  visitText,
} from "@/entities/telegram";
import { toDateKey } from "@/entities/appointment";
import { escapeHtml, sendTelegram, type SendOptions, type Sender } from "@/shared/services/telegram/telegram.service";
import { defaultLocale, isLocale, localeTags, makeT } from "@/shared/i18n";
import { siteConfig } from "@/shared/constants/site.constants";
import { runAutoBooking } from "./auto-booking.service";

export type DailySummary = { visitReminders: number; bookReminders: number; autoBooked: number; autoFailed: number; unlinked: number };

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "";

async function sendOnce(key: string, userId: string, chatId: string, text: string, send: Sender, summary: DailySummary, options: SendOptions = { html: true }) {
  if (!(await claimReminder(key))) return false;
  const result = await send(chatId, text, options);
  if (result.ok) return true;
  await releaseReminder(key);
  if (!result.ok && result.blocked) {
    await unlinkUser(userId);
    summary.unlinked += 1;
  }
  return false;
}

export async function runDaily(now = new Date(), send: Sender = sendTelegram): Promise<DailySummary> {
  const summary: DailySummary = { visitReminders: 0, bookReminders: 0, autoBooked: 0, autoFailed: 0, unlinked: 0 };

  for (const row of await listEnabledAutoBookings()) {
    try {
      const outcome = await runAutoBooking(row, now);
      if (outcome.status === "booked") {
        summary.autoBooked += 1;
        const when = outcome.startsAt.toLocaleString("uk-UA", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
        await notify(row.userId, "Автозапис: ви записані", `${outcome.serviceName}, ${when}, майстер ${outcome.masterName}. Скасувати можна в кабінеті в розділі «Мої записи».`, {
          link: "/dashboard/appointments",
          linkLabel: "Мої записи",
          channels: { telegram: send },
        });
      } else if (outcome.status === "no_slot" || outcome.status === "failed") {
        summary.autoFailed += 1;
        const reason = outcome.status === "failed" ? outcome.reason : "немає вільних вікон біля бажаного часу";
        if (await claimReminder(`auto-fail:${row.userId}:${toDateKey(now)}`)) {
          await notify(row.userId, "Автозапис не спрацював", `Причина: ${reason}. Спробуємо ще раз завтра.`, { channels: { telegram: send } });
        }
      }
    } catch (error) {
      console.error("[auto-booking] failed", row.userId, error);
      summary.autoFailed += 1;
    }
  }

  const autoUsers = new Set((await listEnabledAutoBookings()).map((r) => r.userId));
  for (const link of await listLinks()) {
    const locale = isLocale(link.locale) ? link.locale : defaultLocale;
    const t = makeT(locale);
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
          details: `${t("Майстер")}: ${t(row?.master ?? "")}`,
          location: row?.city ?? undefined,
        });
        const text = visitText({ serviceName: visit.serviceName, startsAt: visit.startsAt, master: row?.master }, t, locale);
        const buttons = [
          [{ text: `🔁 ${t("Перенести запис")}`, data: `mv:${visit.id}` }],
          [{ text: `📅 ${t("Додати в Google Календар")}`, url: calendar }],
          ...(appUrl().startsWith("https://") ? [[{ text: `📋 ${t("Мої записи")}`, url: `${appUrl()}/dashboard/appointments` }]] : []),
        ];
        if (await sendOnce(`visit:${visit.id}`, link.userId, link.chatId, text, send, summary, { html: true, buttons })) summary.visitReminders += 1;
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
          ? `💆 <b>${t("Скоро час для масажу")}</b>\n\n${t("Рекомендована дата")}: ${escapeHtml(plan.dueDate.toLocaleDateString(localeTags[locale], { day: "numeric", month: "long" }))}. ${t("Запишіться заздалегідь, поки є вільні вікна.")}`
          : `💆 <b>${t("Час записатись на масаж")}</b>\n\n${t("Регулярність дає результат. Оберіть зручний день, а я нагадаю про візит.")}`;
      const buttons = appUrl().startsWith("https://") ? [[{ text: `🌿 ${t("Записатись")}`, url: `${appUrl()}/dashboard/book` }]] : [];
      if (await sendOnce(reminder.key, link.userId, link.chatId, text, send, summary, { html: true, buttons })) summary.bookReminders += 1;
    }
  }
  return summary;
}

