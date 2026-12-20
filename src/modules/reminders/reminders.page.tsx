import { CalendarSync, Send } from "lucide-react";
import { getAutoBooking } from "@/entities/auto-booking";
import { listServices } from "@/entities/service";
import { getLink } from "@/entities/telegram";
import { AutoBookingFormComponent, TelegramCardComponent } from "@/features/reminders";
import { requireUser } from "@/shared/services/auth/session.service";
import { botUsername, isTelegramConfigured } from "@/shared/services/telegram/telegram.service";
import { getPreferences } from "@/entities/preference";
import { getT } from "@/shared/i18n/get-t.server";
import { listActiveMastersWithServices } from "@/entities/master";
import { Card, PageTitle } from "@/shared/ui";

// component
async function RemindersPageComponent() {
  const t = await getT();
  const user = await requireUser();
  const [link, auto, services, prefs, mastersView] = await Promise.all([
    getLink(user.id),
    getAutoBooking(user.id),
    listServices(),
    getPreferences(user.id),
    listActiveMastersWithServices(),
  ]);
  const bookable = services.filter((s) => s.active && !s.tags?.includes("free_first"));
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Нагадування й автозапис")}</PageTitle>
        <p className="text-sm text-muted">{t("Telegram, Google Календар і автоматичний запис, щоб масаж не випадав із життя")}{prefs ? "" : t(". Спершу пройдіть підбір масажу, тоді підказки стануть точнішими")}.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card as="section" className="space-y-3">
          <h2 className="flex items-center gap-2 font-medium">
            <Send className="size-4 text-brand" /> Telegram
          </h2>
          <TelegramCardComponent
            linked={Boolean(link)}
            username={link?.username ?? ""}
            configured={isTelegramConfigured() && Boolean(botUsername())}
            remindVisits={link?.remindVisits ?? true}
            remindToBook={link?.remindToBook ?? true}
          />
        </Card>
        <Card as="section" className="space-y-3">
          <h2 className="flex items-center gap-2 font-medium">
            <CalendarSync className="size-4 text-brand" /> {t("Google Календар")}</h2>
          <p className="text-sm text-muted">
            {t("У розділах «Календар» і «Мої записи» біля кожного майбутнього візиту є кнопка «Google Календар». Вона відкриває готову подію, лишається натиснути «Зберегти». Для Apple та Outlook є файл .ics з нагадуваннями за добу й за 2 години.")}</p>
        </Card>
      </div>
      <Card as="section" className="space-y-3">
        <h2 className="font-medium">{t("Автозапис")}</h2>
        <p className="text-sm text-muted">{t("Оберіть послугу, як часто й о котрій. Ми самі знайдемо вільне вікно й запишемо вас, а ви отримаєте сповіщення (і в Telegram, якщо підключено).")}</p>
        {bookable.length ? (
          <AutoBookingFormComponent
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
      </Card>
    </div>
  );
}

export default RemindersPageComponent;
