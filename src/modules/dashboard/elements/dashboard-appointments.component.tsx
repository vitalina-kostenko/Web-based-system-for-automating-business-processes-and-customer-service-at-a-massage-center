import { AppointmentList, type AppointmentView } from "@/entities/appointment";
import { ClientRatingBadge, type ClientRatingSummary } from "@/entities/client-rating";
import { StatusActions } from "@/features/manage-appointment";
import { ReschedulePanel } from "@/features/reschedule-appointment";

// interface
type DashboardAppointmentsProps = {
  items: AppointmentView[];
  manage?: boolean;
  clientRatings?: Map<string, ClientRatingSummary>;
};

// component
export function DashboardAppointments({ items, manage = false, clientRatings }: DashboardAppointmentsProps) {
  const now = new Date();
  // return
  return (
    <AppointmentList
      items={items}
      manage={manage}
      renderMeta={(item) => (manage ? <ClientRatingBadge summary={clientRatings?.get(item.clientId)} /> : null)}
      renderLeading={(item) =>
        (item.status === "pending" || item.status === "confirmed") && item.startsAt > now ? <ReschedulePanel id={item.id} /> : null
      }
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
    />
  );
}
