export { getFreeSlots, overlaps } from "./lib/slots.util";
export { canChangeStatus, isEditable, statusTransitions, type Actor } from "./lib/status.util";
export { findFreeSlots, isSlotFree, withMasterLock } from "./api/availability.service";
export { listRescheduleSlots, rescheduleAppointment, type AppointmentRow } from "./api/reschedule.service";
export { rescheduleNotice, type RescheduleNotice } from "./lib/reschedule-notice.util";
export { inLastDays, topServices, masterUtilization, type MasterShifts } from "./lib/analytics.util";
export { getAppointmentView, getAppointmentWithAccess, listAppointments, listBusyIntervals, type AppointmentFilter } from "./api/appointment.queries";
export { StatusBadge } from "./ui/status-badge.component";
export { paymentLabels, statusLabels } from "./model/appointment.types";
export type { AppointmentView, AppointmentStatus, PaymentMethod, PaymentStatus } from "./model/appointment.types";
export { summarizeClients, splitByDay, type ClientSummary } from "./lib/clients.util";
export {
  addDays,
  buildReminders,
  monthWeeks,
  planNextVisit,
  startOfDay,
  toDateKey,
  type Reminder,
  type VisitPlan,
} from "./lib/visit-plan.util";
export { buildIcs } from "./lib/ics.util";
export {
  computeReliability,
  isLateCancel,
  reliabilityLabels,
  type Reliability,
  type ReliabilityTier,
} from "./lib/reliability.util";
export {
  cancellationOutcome,
  FREE_FIRST_TAG,
  isFreeFirstVisit,
  noShowOutcome,
  paymentOptions,
  type MethodOption,
} from "./lib/payment-rules.util";
export { ClientsTable } from "./ui/clients-table.component";
export { AppointmentList } from "./ui/appointment-list.component";
