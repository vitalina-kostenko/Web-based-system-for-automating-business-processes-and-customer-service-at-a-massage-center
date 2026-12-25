export type PaymentOutcome = "paid" | "failed" | "cancelled";

export type InvoiceState = "waiting" | "declined" | "paid" | "expired";

// interface
export interface IInvoiceRequest {
  reference: string;
  amount: number;
  description: string;
  returnUrl: string;
  webhookUrl: string;
}

export interface IInvoice { ref: string; pageUrl: string }

export interface IInvoiceStatus {
  state: InvoiceState;
  amount: number;
  currency: number;
  reference: string | null;
  cardMask: string | null;
  failureReason: string | null;
}

export interface IPaymentGateway {
  createInvoice(request: IInvoiceRequest): Promise<IInvoice>;
  getInvoice(ref: string): Promise<IInvoiceStatus>;
  removeInvoice(ref: string): Promise<void>;
  readWebhook(rawBody: string, headers: Headers): Promise<string | null>;
}
