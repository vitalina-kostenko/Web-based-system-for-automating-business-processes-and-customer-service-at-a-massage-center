import { createMonobankGateway } from "@/entities/payment/api/monobank.gateway";
import { normalizeProvider, type PaymentProvider } from "@/entities/payment/lib/provider.util";
import type { IPaymentGateway } from "@/entities/payment/model/gateway.types";

let monobank: { token: string; gateway: IPaymentGateway } | null = null;

export function activeProvider(): PaymentProvider {
  const provider = normalizeProvider(process.env.PAYMENT_PROVIDER);
  if (!provider) throw new Error("PAYMENT_PROVIDER must be test or monobank");

  return provider;
}

export function gatewayFor(provider: string): IPaymentGateway | null {
  if (normalizeProvider(provider) !== "monobank") return null;
  const token = process.env.MONOBANK_TOKEN?.trim();
  if (!token) throw new Error("MONOBANK_TOKEN is not set");
  if (monobank?.token !== token) monobank = { token, gateway: createMonobankGateway({ token }) };

  return monobank.gateway;
}

export function canPayByCard() {
  try {
    const provider = activeProvider();

    return provider === "test" || Boolean(gatewayFor(provider));
  } catch (error) {
    console.error("[payment] card payment is not configured", error instanceof Error ? error.message : "unknown");

    return false;
  }
}
