import type { FC } from "react";
import { AppointmentListComponent } from "@/entities/appointment/ui/appointment-list";
import { type IAppointmentView } from "@/entities/appointment";
import { ClientRatingBadgeComponent } from "@/entities/client-rating/ui/client-rating-badge";
import { type IClientRatingSummary } from "@/entities/client-rating";
import { MasterAwayComponent } from "@/modules/appointments/elements/master-away";
import type { IVisitNote } from "@/entities/visit-note";
import { NoteSummaryComponent } from "@/modules/appointments/elements/note-summary";
import { VisitNoteFormComponent } from "@/modules/appointments/elements/visit-note-form";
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
  awayIds: string[];
  notes?: IVisitNote[];
  advice?: Map<string, string>;
  clientRatings?: Map<string, IClientRatingSummary>;
}

// utils
const isOpen = (item: IAppointmentView) => item.status === "pending" || item.status === "confirmed";
const isFinished = (item: IAppointmentView) => item.status === "completed" || item.status === "no_show";

// component
const AppointmentItemsComponent: FC<Readonly<IProps>> = (props) => {
  const { items, manage, reviewedIds, ratedIds, awayIds, notes, advice, clientRatings } = props;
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
        if (awayIds.includes(item.id)) return <MasterAwayComponent appointmentId={item.id} manage={manage} />;
        const rate = manage && isFinished(item) && !ratedIds.includes(item.id);
        const review = !manage && item.status === "completed" && !reviewedIds.includes(item.id);
        const homeAdvice = advice?.get(item.id);
        const last = isOpen(item) ? notes?.find((note) => note.clientId === item.clientId && (note.work || note.attention)) : undefined;
        const canWrite = Boolean(notes) && item.status === "completed";
        if (!rate && !review && !homeAdvice && !last && !canWrite) return null;

        return (
          <div className="flex flex-wrap items-start gap-3 [&>div]:w-full">
            {homeAdvice && <NoteSummaryComponent title="Advice from your master" lines={[homeAdvice]} />}
            {last && <NoteSummaryComponent title="From your last note about this client" lines={[last.work, last.attention].filter(Boolean)} />}
            {canWrite && <VisitNoteFormComponent appointmentId={item.id} note={notes?.find((note) => note.appointmentId === item.id)} />}
            {rate && <RateClientFormComponent appointmentId={item.id} />}
            {review && <ReviewFormComponent appointmentId={item.id} />}
          </div>
        );
      }}
    />
  );
};

export default AppointmentItemsComponent;
