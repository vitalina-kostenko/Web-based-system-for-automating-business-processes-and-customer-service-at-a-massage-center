export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
export type PaymentStatus = "unpaid" | "paid" | "refunded";
export type PaymentMethod = "onsite" | "wallet" | "card" | "package";

export interface IAppointmentView {
  id: string;
  clientId: string;
  serviceId: string;
  masterId: string;
  clientName: string;
  clientEmail: string;
  serviceName: string;
  masterName: string;
  startsAt: Date;
  endsAt: Date;
  status: AppointmentStatus;
  price: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  arrivedLate: boolean;
  lateCancel: boolean;
}

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  onsite: "Pay on site",
  wallet: "Paid from wallet",
  card: "Card payment",
  package: "From a package",
};
