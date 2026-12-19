import { paymentLabels, StatusBadge, type AppointmentView } from "@/entities/appointment";
import { googleCalendarUrl } from "@/entities/telegram/client";
import { StatusActions } from "@/features/manage-appointment";
import { ReviewForm } from "@/features/leave-review";
import { RateClientForm } from "@/features/rate-client";
import type { ClientRatingSummary } from "@/entities/client-rating";
import { ClientRatingBadge } from "./client-rating-badge.component";
import { ReschedulePanel } from "@/features/reschedule-appointment";
import { formatDateTime, formatPrice } from "@/shared/lib/format.util";

// interface
type AppointmentsListProps = {
  items: AppointmentView[];
  /** Режим керування: власник або майстер бачить клієнта й може підтверджувати / завершувати. */
  manage?: boolean;
  reviewedIds?: string[];
  /** Підсумки оцінок клієнтів від усіх майстрів (лише в режимі керування). */
  clientRatings?: Map<string, ClientRatingSummary>;
  /** Записи, за якими клієнта вже оцінено. */
  ratedIds?: string[];
};

// component
export function AppointmentsList({ items, manage = false, reviewedIds = [], clientRatings, ratedIds = [] }: AppointmentsListProps) {
  const now = new Date();
  if (items.length === 0) {
    return <p className="card text-center text-sm text-muted">Записів поки немає</p>;
  }
  // return
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const canReschedule = (item.status === "pending" || item.status === "confirmed") && item.startsAt > now;
        return (
          <li key={item.id} className="card space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.serviceName}</span>
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-sm text-muted">
                  {formatDateTime(item.startsAt)} · {item.masterName}
                  {manage && ` · ${item.clientName}`}
                </p>
                {manage && <ClientRatingBadge summary={clientRatings?.get(item.clientId)} />}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:justify-end">
                <span className="text-right">
                  <span className="block whitespace-nowrap font-semibold">
                    {item.paymentMethod === "package" ? "Пакет" : formatPrice(item.price)}
                  </span>
                  <span className="block text-xs text-muted">
                    {item.paymentStatus === "refunded"
                      ? "Повернено"
                      : item.paymentStatus === "paid"
                        ? item.paymentMethod === "onsite" ? "Оплачено" : paymentLabels[item.paymentMethod]
                        : item.paymentMethod === "card" ? "Очікує оплати" : "Оплата на місці"}
                  </span>
                </span>
                {!manage && item.startsAt > now && item.status !== "cancelled" && (
                  <a
                    href={googleCalendarUrl({ title: `${item.serviceName} · Calma`, startsAt: item.startsAt, endsAt: item.endsAt, details: `Майстер: ${item.masterName}` })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost px-2 text-xs"
                    title="Додати в Google Календар"
                  >
                    Google Календар
                  </a>
                )}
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
            {canReschedule && <ReschedulePanel id={item.id} />}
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
