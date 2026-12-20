import { paymentLabels, StatusBadge, type AppointmentView } from "@/entities/appointment";
import { googleCalendarUrl } from "@/entities/telegram/client";
import { StatusActions } from "@/features/manage-appointment";
import { ReviewForm } from "@/features/leave-review";
import { RateClientForm } from "@/features/rate-client";
import type { ClientRatingSummary } from "@/entities/client-rating";
import { ClientRatingBadge } from "./client-rating-badge.component";
import { ReschedulePanel } from "@/features/reschedule-appointment";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";

// interface
type AppointmentsListProps = {
  items: AppointmentView[];
  manage?: boolean;
  reviewedIds?: string[];
  clientRatings?: Map<string, ClientRatingSummary>;
  ratedIds?: string[];
};

// component
export async function AppointmentsList({ items, manage = false, reviewedIds = [], clientRatings, ratedIds = [] }: AppointmentsListProps) {
  const locale = await getLocale();
  const t = await getT();
  const now = new Date();
  if (items.length === 0) {
    return <p className="card text-center text-sm text-muted">{t("Записів поки немає")}</p>;
  }
  // return
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const canReschedule = (item.status === "pending" || item.status === "confirmed") && item.startsAt > now;
        return (
          <li key={item.id} className="card space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold">{t(item.serviceName)}</span>
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-sm text-muted">
                  {formatDateTime(item.startsAt, localeTags[locale])} · {t(item.masterName)}
                  {manage && ` · ${item.clientName}`}
                </p>
                {manage && <ClientRatingBadge summary={clientRatings?.get(item.clientId)} />}
              </div>
              <span className="shrink-0 text-right">
                <span className="block whitespace-nowrap text-base font-semibold">
                  {item.paymentMethod === "package" ? t("Пакет") : formatPrice(item.price)}
                </span>
                <span className="block text-sm text-muted">
                  {item.paymentStatus === "refunded"
                    ? t("Повернено")
                    : item.paymentStatus === "paid"
                      ? item.paymentMethod === "onsite" ? t("Оплачено") : t(paymentLabels[item.paymentMethod])
                      : item.paymentMethod === "card" ? t("Очікує оплати") : t("Оплата на місці")}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap items-start gap-2 border-t border-border pt-3 text-sm">
              {canReschedule && <ReschedulePanel id={item.id} />}
              {!manage && item.startsAt > now && (item.status === "pending" || item.status === "confirmed") && (
                <a
                  href={googleCalendarUrl({ title: `${item.serviceName} · Calma`, startsAt: item.startsAt, endsAt: item.endsAt, details: `Майстер: ${item.masterName}` })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline btn-sm"
                  title={t("Додати в Google Календар")}
                >
                  {t("Google Календар")}</a>
              )}
              <div className="ml-auto">
                <StatusActions
                  id={item.id}
                  status={item.status}
                  canManage={manage}
                  startsAt={item.startsAt}
                  arrivedLate={item.arrivedLate}
                  started={item.startsAt <= now}
                />
              </div>
            </div>
            {manage && (item.status === "completed" || item.status === "no_show") && !ratedIds.includes(item.id) && (
              <RateClientForm appointmentId={item.id} />
            )}
            {!manage && item.status === "completed" && !reviewedIds.includes(item.id) && (
              <ReviewForm appointmentId={item.id} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
