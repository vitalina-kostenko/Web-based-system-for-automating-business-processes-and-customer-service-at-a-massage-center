import { createVerify } from "node:crypto";
import type { IInvoiceStatus, InvoiceState, IPaymentGateway } from "@/entities/payment/model/gateway.types";

// interface
interface IMonobankStatus {
  invoiceId: string;
  status: string;
  amount: number;
  ccy: number;
  reference?: string;
  failureReason?: string;
  paymentInfo?: { maskedPan?: string };
}

interface IMonobankOptions { token: string; request?: typeof fetch }

// constant
const API_URL = "https://api.monobank.ua/api/merchant";

const TIMEOUT_MS = 10_000;

const INVOICE_VALID_SEC = 3600;

const KEY_REFRESH_MS = 60_000;

export const UAH = 980;

const STATES: Record<string, InvoiceState> = {
  created: "waiting",
  processing: "waiting",
  hold: "waiting",
  success: "paid",
  failure: "declined",
  expired: "expired",
  reversed: "reversed",
};

const PAGE_HOSTS = ["mbnk.biz", "monobank.ua"];

// utils
export function isBankPage(pageUrl: unknown): pageUrl is string {
  if (typeof pageUrl !== "string" || !URL.canParse(pageUrl)) return false;
  const { protocol, hostname, username } = new URL(pageUrl);

  return protocol === "https:" && !username && PAGE_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

export function verifyMonobankSignature(rawBody: string, signature: string, publicKey: string) {
  try {
    const pem = Buffer.from(publicKey, "base64").toString("utf8");

    return createVerify("SHA256").update(rawBody).verify(pem, Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}

function toStatus(body: IMonobankStatus): IInvoiceStatus {
  const state = STATES[body.status];
  if (!state) throw new Error(`monobank: unexpected invoice status ${body.status}`);
  const lastDigits = body.paymentInfo?.maskedPan?.slice(-4);

  return {
    state,
    amount: body.amount / 100,
    currency: body.ccy,
    reference: body.reference ?? null,
    cardMask: lastDigits ? `•••• ${lastDigits}` : null,
    failureReason: body.failureReason ?? null,
  };
}

export function createMonobankGateway({ token, request = fetch }: IMonobankOptions): IPaymentGateway {
  let cachedKey = "";
  let keyLoadedAt = 0;

  async function call<T>(path: string, body?: Record<string, unknown>): Promise<T> {
    const response = await request(`${API_URL}${path}`, {
      method: body ? "POST" : "GET",
      headers: { "X-Token": token, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) throw new Error(`monobank: ${path.split("?")[0]} answered ${response.status}`);
    const text = await response.text();

    return (text ? JSON.parse(text) : {}) as T;
  }

  async function loadKey() {
    const { key } = await call<{ key: string }>("/pubkey");
    cachedKey = key;
    keyLoadedAt = Date.now();
  }

  return {
    async createInvoice(invoice) {
      const created = await call<{ invoiceId: string; pageUrl: string }>("/invoice/create", {
        amount: invoice.amount * 100,
        ccy: UAH,
        merchantPaymInfo: { reference: invoice.reference, destination: invoice.description },
        redirectUrl: invoice.returnUrl,
        webHookUrl: invoice.webhookUrl,
        validity: INVOICE_VALID_SEC,
        paymentType: "debit",
      });

      if (!created.invoiceId || !isBankPage(created.pageUrl)) throw new Error("monobank: invalid invoice response");

      return { ref: created.invoiceId, pageUrl: created.pageUrl };
    },

    async getInvoice(ref) {
      return toStatus(await call<IMonobankStatus>(`/invoice/status?invoiceId=${encodeURIComponent(ref)}`));
    },

    async removeInvoice(ref) {
      await call("/invoice/remove", { invoiceId: ref });
    },

    acceptsPage: isBankPage,

    async readWebhook(rawBody, headers) {
      const signature = headers.get("x-sign");
      if (!signature) return null;
      if (!cachedKey) await loadKey();

      if (!verifyMonobankSignature(rawBody, signature, cachedKey)) {
        if (Date.now() - keyLoadedAt < KEY_REFRESH_MS) return null;
        await loadKey();
        if (!verifyMonobankSignature(rawBody, signature, cachedKey)) return null;
      }

      return (JSON.parse(rawBody) as Partial<IMonobankStatus>).invoiceId ?? null;
    },
  };
}
