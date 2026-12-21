import type { FC } from "react";
import { AppointmentListComponent } from "@/entities/appointment/ui/appointment-list";
import { type IAppointmentView } from "@/entities/appointment";
import { ClientRatingBadgeComponent } from "@/entities/client-rating/ui/client-rating-badge";
import { type IClientRatingSummary } from "@/entities/client-rating";
import { ReviewFormComponent } from "@/modules/appointments/elements/review-form";
import { StatusActionsComponent } from "@/features/manage-appointment/ui/status-actions";
import { RateClientFormComponent } from "@/modules/appointments/elements/rate-client-form";
import { ReschedulePanelComponent } from "@/features/reschedule-appointment/ui/reschedule-panel";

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
const AppointmentItemsComponent: FC<Readonly<IProps>> = (props) => {
  const { items, manage, reviewedIds, ratedIds, clientRatings } = props;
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
};

export default AppointmentItemsComponent;
