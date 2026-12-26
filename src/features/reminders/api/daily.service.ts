import { eq } from "drizzle-orm";
import { db, locations, masters } from "@/shared/models";
import { listAppointments, planNextVisit, toDateKey } from "@/entities/appointment";
import { isMasterAway } from "@/entities/master";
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
import { escapeHtml, sendTelegram, type ISendOptions, type Sender } from "@/shared/services/telegram/telegram.service";
import { DEFAULT_LOCALE, isLocale, LOCALE_TAGS } from "@/shared/i18n";
import { makeT } from "@/shared/i18n/translate.util";
import { SITE_CONFIG } from "@/shared/constants/site.constants";
import { runAutoBooking } from "@/features/reminders/api/auto-booking.service";

export interface IDailySummary { visitReminders: number; bookReminders: number; autoBooked: number; autoFailed: number; unlinked: number }

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "";

async function sendOnce(key: string, userId: string, chatId: string, text: string, send: Sender, summary: IDailySummary, options: ISendOptions = { html: true }) {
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

export async function runDaily(now = new Date(), send: Sender = sendTelegram): Promise<IDailySummary> {
  const summary: IDailySummary = { visitReminders: 0, bookReminders: 0, autoBooked: 0, autoFailed: 0, unlinked: 0 };

  for (const row of await listEnabledAutoBookings()) {
    try {
      const outcome = await runAutoBooking(row, now);

      if (outcome.status === "booked") {
        summary.autoBooked += 1;
        const when = outcome.startsAt.toLocaleString("uk-UA", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

        await notify(row.userId, "Auto-booking: you are booked", `${outcome.serviceName}, ${when}, master ${outcome.masterName}. You can cancel in your account under “My bookings”.`, {
          link: "/dashboard/appointments",
          linkLabel: "My bookings",
          channels: { telegram: send },
        });
      } else if (outcome.status === "no_slot" || outcome.status === "failed") {
        summary.autoFailed += 1;
        const reason = outcome.status === "failed" ? outcome.reason : "no free slots near the preferred time";

        if (await claimReminder(`auto-fail:${row.userId}:${toDateKey(now)}`)) {
          await notify(row.userId, "Auto-booking did not work", `Reason: ${reason}. We will try again tomorrow.`, { channels: { telegram: send } });
        }
      }
    } catch (error) {
      console.error("[auto-booking] failed", row.userId, error);
      summary.autoFailed += 1;
    }
  }

  const autoUsers = new Set((await listEnabledAutoBookings()).map((r) => r.userId));

  for (const link of await listLinks()) {
    const locale = isLocale(link.locale) ? link.locale : DEFAULT_LOCALE;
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
          title: `${visit.serviceName} · ${SITE_CONFIG.name}`,
          startsAt: visit.startsAt,
          endsAt: visit.endsAt,
          details: `${t("Master")}: ${t(row?.master ?? "")}`,
          location: row?.city ?? undefined,
        });

        const away = await isMasterAway(visit.masterId, toDateKey(visit.startsAt));
        const text = visitText({ serviceName: visit.serviceName, startsAt: visit.startsAt, master: row?.master, away }, t, locale);

        const buttons = [
          [{ text: `🔁 ${t("Move booking")}`, data: `mv:${visit.id}` }],
          [{ text: `📅 ${t("Add to Google Calendar")}`, url: calendar }],
          ...(appUrl().startsWith("https://") ? [[{ text: `📋 ${t("My bookings")}`, url: `${appUrl()}/dashboard/appointments` }]] : []),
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
          ? `💆 <b>${t("Massage time is coming up")}</b>\n\n${t("Recommended date")}: ${escapeHtml(plan.dueDate.toLocaleDateString(LOCALE_TAGS[locale], { day: "numeric", month: "long" }))}. ${t("Book ahead while there are free slots.")}`
          : `💆 <b>${t("Time to book a massage")}</b>\n\n${t("Regular sessions give results. Pick a convenient day and I will remind you about the visit.")}`;

      const buttons = appUrl().startsWith("https://") ? [[{ text: `🌿 ${t("Book now")}`, url: `${appUrl()}/dashboard/book` }]] : [];
      if (await sendOnce(reminder.key, link.userId, link.chatId, text, send, summary, { html: true, buttons })) summary.bookReminders += 1;
    }
  }

  return summary;
}
