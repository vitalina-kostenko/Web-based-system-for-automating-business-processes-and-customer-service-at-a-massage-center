import { CalendarSync, Send } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { db, masters, masterServices } from "@/shared/models";
import { getAutoBooking } from "@/entities/auto-booking";
import { listServices } from "@/entities/service";
import { getLink } from "@/entities/telegram";
import { AutoBookingForm, TelegramCard } from "@/features/reminders";
import { requireUser } from "@/shared/services/auth/session.service";
import { botUsername, isTelegramConfigured } from "@/shared/services/telegram/telegram.service";
import { getPreferences } from "@/entities/preference";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function RemindersPage() {
  const t = await getT();
  const user = await requireUser();
  const [link, auto, services, prefs, links] = await Promise.all([
    getLink(user.id),
    getAutoBooking(user.id),
    listServices(),
    getPreferences(user.id),
    db
      .select({ id: masters.id, name: masters.name, serviceId: masterServices.serviceId })
      .from(masters)
      .innerJoin(masterServices, and(eq(masterServices.masterId, masters.id)))
      .where(eq(masters.active, true)),
  ]);
  const bookable = services.filter((s) => s.active && !s.tags?.includes("free_first"));
  const mastersView = [...new Map(links.map((m) => [m.id, { id: m.id, name: m.name, serviceIds: links.filter((x) => x.id === m.id).map((x) => x.serviceId) }])).values()];
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t("Нагадування й автозапис")}</h1>
        <p className="text-sm text-muted">{t("Telegram, Google Календар і автоматичний запис, щоб масаж не випадав із життя")}{prefs ? "" : t(". Спершу пройдіть підбір масажу, тоді підказки стануть точнішими")}.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="flex items-center gap-2 font-medium">
            <Send className="size-4 text-brand" /> Telegram
          </h2>
          <TelegramCard
            linked={Boolean(link)}
            username={link?.username ?? ""}
            configured={isTelegramConfigured() && Boolean(botUsername())}
            remindVisits={link?.remindVisits ?? true}
            remindToBook={link?.remindToBook ?? true}
          />
        </section>
        <section className="card space-y-3">
          <h2 className="flex items-center gap-2 font-medium">
            <CalendarSync className="size-4 text-brand" /> {t("Google Календар")}</h2>
          <p className="text-sm text-muted">
            {t("У розділах «Календар» і «Мої записи» біля кожного майбутнього візиту є кнопка «Google Календар». Вона відкриває готову подію, лишається натиснути «Зберегти». Для Apple та Outlook є файл .ics з нагадуваннями за добу й за 2 години.")}</p>
        </section>
      </div>
      <section className="card space-y-3">
        <h2 className="font-medium">{t("Автозапис")}</h2>
        <p className="text-sm text-muted">{t("Оберіть послугу, як часто й о котрій. Ми самі знайдемо вільне вікно й запишемо вас, а ви отримаєте сповіщення (і в Telegram, якщо підключено).")}</p>
        {bookable.length ? (
          <AutoBookingForm
            services={bookable.map((s) => ({ id: s.id, name: s.name }))}
            masters={mastersView}
            defaultServiceId={bookable[0].id}
            initial={
              auto
                ? { enabled: auto.enabled, everyDays: auto.everyDays, time: auto.timeOfDay, serviceId: auto.serviceId, masterId: auto.masterId, nextDate: auto.nextDate, lastResult: auto.lastResult }
                : null
            }
          />
        ) : (
          <p className="text-sm text-muted">{t("Послуг для автозапису ще немає.")}</p>
        )}
      </section>
    </div>
  );
}
