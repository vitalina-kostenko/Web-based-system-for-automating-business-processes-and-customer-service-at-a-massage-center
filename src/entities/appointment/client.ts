// Безпечні для клієнтських компонентів частини (без доступу до бази).
export { paymentOptions, type MethodOption } from "./lib/payment-rules.util";
export { reliabilityLabels, type ReliabilityTier } from "./lib/reliability.util";
export { paymentLabels, statusLabels } from "./model/appointment.types";
export type { AppointmentStatus, PaymentMethod, PaymentStatus } from "./model/appointment.types";
