import { CalendarSync, Send } from "lucide-react";
import { getAutoBooking } from "@/entities/auto-booking";
import { listServices } from "@/entities/service";
import { getLink } from "@/entities/telegram";
import { AutoBookingFormComponent } from "@/modules/reminders/elements/auto-booking-form";
import { TelegramCardComponent } from "@/modules/reminders/elements/telegram-card";
import { requireUser } from "@/shared/services/auth/session.service";
import { botUsername, isTelegramConfigured } from "@/shared/services/telegram/telegram.service";
import { getPreferences } from "@/entities/preference";
import { getT } from "@/shared/i18n/get-t.server";
import { listActiveMastersWithServices } from "@/entities/master";
import { Card, PageTitle } from "@/shared/ui";

// module
const RemindersModule = async () => {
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
        <PageTitle>{t("Reminders and auto-booking")}</PageTitle>
        <p className="text-sm text-muted">{t("Telegram, Google Calendar and automatic booking so that massage does not drop out of your life")}{prefs ? "" : t(". Take the massage quiz first, then the hints will be more accurate")}.</p>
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
            <CalendarSync className="size-4 text-brand" /> {t("Google Calendar")}</h2>
          <p className="text-sm text-muted">
            {t("In \"Calendar\" and \"My bookings\" there is a \"Google Calendar\" button next to every upcoming visit. It opens a ready event; you only need to press \"Save\". For Apple and Outlook there is an .ics file with reminders a day ahead and 2 hours before.")}</p>
        </Card>
      </div>
      <Card as="section" className="space-y-3">
        <h2 className="font-medium">{t("Auto-booking")}</h2>
        <p className="text-sm text-muted">{t("Choose a service, how often and at what time. We will find a free slot and book you in ourselves, and you will get a notification (and in Telegram, if connected).")}</p>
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
          <p className="text-sm text-muted">{t("There are no services for auto-booking yet.")}</p>
        )}
      </Card>
    </div>
  );
};

export default RemindersModule;
