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
  pending: "Очікує",
  confirmed: "Підтверджено",
  completed: "Завершено",
  cancelled: "Скасовано",
  no_show: "Не прийшов",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  onsite: "Оплата на місці",
  wallet: "Оплачено з гаманця",
  card: "Оплата карткою",
  package: "За пакетом",
};
