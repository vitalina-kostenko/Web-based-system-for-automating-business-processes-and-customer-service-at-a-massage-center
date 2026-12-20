export { getFreeSlots, overlaps } from "@/entities/appointment/lib/slots.util";
export { canChangeStatus, isEditable, STATUS_TRANSITIONS, type IActor } from "@/entities/appointment/lib/status.util";
export { findFreeSlots, isSlotFree, withMasterLock } from "@/entities/appointment/api/availability.service";
export { listRescheduleSlots, rescheduleAppointment, type AppointmentRow } from "@/entities/appointment/api/reschedule.service";
export { rescheduleNotice, type IRescheduleNotice } from "@/entities/appointment/lib/reschedule-notice.util";
export { inLastDays, topServices, masterUtilization, type IMasterShifts } from "@/entities/appointment/lib/analytics.util";
export { getAppointmentView, getAppointmentWithAccess, listAppointments, listBusyIntervals, type IAppointmentFilter } from "@/entities/appointment/api/appointment.queries";
export { default as StatusBadgeComponent } from "@/entities/appointment/ui/status-badge.component";
export { PAYMENT_LABELS, STATUS_LABELS } from "@/entities/appointment/model/appointment.types";
export type { IAppointmentView, AppointmentStatus, PaymentMethod, PaymentStatus } from "@/entities/appointment/model/appointment.types";
export { summarizeClients, splitByDay, type IClientSummary } from "@/entities/appointment/lib/clients.util";
export {
  addDays,
  buildReminders,
  monthWeeks,
  planNextVisit,
  startOfDay,
  toDateKey,
  type IReminder,
  type IVisitPlan,
} from "@/entities/appointment/lib/visit-plan.util";
export { buildIcs } from "@/entities/appointment/lib/ics.util";
export {
  computeReliability,
  isLateCancel,
  RELIABILITY_LABELS,
  type IReliability,
  type ReliabilityTier,
} from "@/entities/appointment/lib/reliability.util";
export {
  cancellationOutcome,
  FREE_FIRST_TAG,
  isFreeFirstVisit,
  noShowOutcome,
  paymentOptions,
  type IMethodOption,
} from "@/entities/appointment/lib/payment-rules.util";
export { default as ClientsTableComponent } from "@/entities/appointment/ui/clients-table.component";
export { default as AppointmentListComponent } from "@/entities/appointment/ui/appointment-list.component";
