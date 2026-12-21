import type { FC } from "react";
import { AppointmentListComponent } from "@/entities/appointment/ui/appointment-list";
import { type IAppointmentView } from "@/entities/appointment";
import { ClientRatingBadgeComponent } from "@/entities/client-rating/ui/client-rating-badge";
import { type IClientRatingSummary } from "@/entities/client-rating";
import { StatusActionsComponent } from "@/features/manage-appointment/ui/status-actions";
import { ReschedulePanelComponent } from "@/features/reschedule-appointment/ui/reschedule-panel";

// interface
interface IProps {
  items: IAppointmentView[];
  manage?: boolean;
  clientRatings?: Map<string, IClientRatingSummary>;
}

// component
const DashboardAppointmentsComponent: FC<Readonly<IProps>> = (props) => {
  const { items, manage = false, clientRatings } = props;
  const now = new Date();

  // return
  return (
    <AppointmentListComponent
      items={items}
      manage={manage}
      renderMeta={(item) => (manage ? <ClientRatingBadgeComponent summary={clientRatings?.get(item.clientId)} /> : null)}
      renderLeading={(item) =>
        (item.status === "pending" || item.status === "confirmed") && item.startsAt > now ? <ReschedulePanelComponent id={item.id} /> : null
      }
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
    />
  );
};

export default DashboardAppointmentsComponent;
