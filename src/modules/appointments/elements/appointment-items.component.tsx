import { AppointmentListComponent, type IAppointmentView } from "@/entities/appointment";
import { ClientRatingBadgeComponent, type IClientRatingSummary } from "@/entities/client-rating";
import { ReviewFormComponent } from "@/features/leave-review";
import { StatusActionsComponent } from "@/features/manage-appointment";
import { RateClientFormComponent } from "@/features/rate-client";
import { ReschedulePanelComponent } from "@/features/reschedule-appointment";

// interface
interface IProps {
  items: IAppointmentView[];
  manage: boolean;
  reviewedIds: string[];
  ratedIds: string[];
  clientRatings?: Map<string, IClientRatingSummary>;
}

// utils
const isOpen = (item: IAppointmentView) => item.status === "pending" || item.status === "confirmed";
const isFinished = (item: IAppointmentView) => item.status === "completed" || item.status === "no_show";

// component
function AppointmentItemsComponent({ items, manage, reviewedIds, ratedIds, clientRatings }: IProps) {
  const now = new Date();
  // return
  return (
    <AppointmentListComponent
      items={items}
      manage={manage}
      renderMeta={(item) => (manage ? <ClientRatingBadgeComponent summary={clientRatings?.get(item.clientId)} /> : null)}
      renderLeading={(item) => (isOpen(item) && item.startsAt > now ? <ReschedulePanelComponent id={item.id} /> : null)}
      renderActions={(item) => (
        <StatusActionsComponent
          id={item.id}
          status={item.status}
          canManage={manage}
          startsAt={item.startsAt}
          arrivedLate={item.arrivedLate}
          started={item.startsAt <= now}
        />
      )}
      renderFooter={(item) => {
        if (manage && isFinished(item) && !ratedIds.includes(item.id)) return <RateClientFormComponent appointmentId={item.id} />;
        if (!manage && item.status === "completed" && !reviewedIds.includes(item.id)) return <ReviewFormComponent appointmentId={item.id} />;
        return null;
      }}
    />
  );
}

export default AppointmentItemsComponent;
