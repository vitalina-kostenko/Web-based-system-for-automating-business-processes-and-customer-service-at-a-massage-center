import { AppointmentList, type AppointmentView } from "@/entities/appointment";
import { ClientRatingBadge, type ClientRatingSummary } from "@/entities/client-rating";
import { ReviewForm } from "@/features/leave-review";
import { StatusActions } from "@/features/manage-appointment";
import { RateClientForm } from "@/features/rate-client";
import { ReschedulePanel } from "@/features/reschedule-appointment";

// interface
type AppointmentItemsProps = {
  items: AppointmentView[];
  manage: boolean;
  reviewedIds: string[];
  ratedIds: string[];
  clientRatings?: Map<string, ClientRatingSummary>;
};

// utils
const isOpen = (item: AppointmentView) => item.status === "pending" || item.status === "confirmed";
const isFinished = (item: AppointmentView) => item.status === "completed" || item.status === "no_show";

// component
export function AppointmentItems({ items, manage, reviewedIds, ratedIds, clientRatings }: AppointmentItemsProps) {
  const now = new Date();
  // return
  return (
    <AppointmentList
      items={items}
      manage={manage}
      renderMeta={(item) => (manage ? <ClientRatingBadge summary={clientRatings?.get(item.clientId)} /> : null)}
      renderLeading={(item) => (isOpen(item) && item.startsAt > now ? <ReschedulePanel id={item.id} /> : null)}
      renderActions={(item) => (
        <StatusActions
          id={item.id}
          status={item.status}
          canManage={manage}
          startsAt={item.startsAt}
          arrivedLate={item.arrivedLate}
          started={item.startsAt <= now}
        />
      )}
      renderFooter={(item) => {
        if (manage && isFinished(item) && !ratedIds.includes(item.id)) return <RateClientForm appointmentId={item.id} />;
        if (!manage && item.status === "completed" && !reviewedIds.includes(item.id)) return <ReviewForm appointmentId={item.id} />;
        return null;
      }}
    />
  );
}
