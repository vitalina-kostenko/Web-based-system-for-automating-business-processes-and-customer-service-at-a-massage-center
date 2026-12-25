import {
  activeProvider,
  checkTestCard,
  claimAttempt,
  maskCard,
  MAX_CARD_ATTEMPTS,
  normalizeProvider,
  patchPendingPayment,
  TEST_BANK_CODE,
  type ICardInput,
  type PaymentRow,
} from "@/entities/payment";
import { CARD_PAUSED, isCardPaused, recordDecline } from "@/features/checkout/api/card-guard.service";
import { settlePayment } from "@/features/checkout/api/settle.service";
import { fail, type ActionResult } from "@/shared/interfaces";

// interface
export type TestBankResult = ActionResult<{ step: "done" | "challenge" }>;

// constant
const challengeRef = (payment: PaymentRow) => `challenge:${payment.id}`;

const CLOSED = "This payment has already been processed.";

const NO_ATTEMPTS = "Too many failed attempts. The payment is closed.";

// utils
const isTestPayment = (payment: PaymentRow) => normalizeProvider(payment.provider) === "test" && activeProvider() === "test";

async function decline(payment: PaymentRow, attempts: number, reason: string): Promise<TestBankResult> {
  await patchPendingPayment(payment.id, { providerRef: null, failureReason: reason });
  await recordDecline(payment, reason);
  if (attempts < MAX_CARD_ATTEMPTS) return fail(reason);
  await settlePayment(payment.id, "failed");

  return fail(NO_ATTEMPTS);
}

async function approve(payment: PaymentRow): Promise<TestBankResult> {
  await patchPendingPayment(payment.id, { failureReason: null });
  const settled = await settlePayment(payment.id, "paid");

  return settled ? { ok: true, step: "done" } : fail(CLOSED);
}

export async function chargeTestCard(payment: PaymentRow, input: ICardInput): Promise<TestBankResult> {
  if (!isTestPayment(payment)) return fail("This payment is being processed by the bank");
  if (payment.status !== "pending") return fail(CLOSED);
  if (await isCardPaused(payment.userId)) return fail(CARD_PAUSED);
  const check = checkTestCard(input);
  if (!check.ok) return check;
  const attempts = await claimAttempt(payment.id, MAX_CARD_ATTEMPTS);
  if (!attempts) return fail(CLOSED);
  const cardMask = maskCard(check.card.number);

  if (check.card.outcome === "decline") return decline(payment, attempts, "The bank declined the payment");
  if (check.card.outcome === "no_funds") return decline(payment, attempts, "Not enough funds on the card");

  if (check.card.outcome === "challenge") {
    await patchPendingPayment(payment.id, { cardMask, providerRef: challengeRef(payment), failureReason: null });

    return { ok: true, step: "challenge" };
  }

  await patchPendingPayment(payment.id, { cardMask });

  return approve(payment);
}

export async function confirmTestCard(payment: PaymentRow, code: string): Promise<TestBankResult> {
  if (!isTestPayment(payment)) return fail("This payment is being processed by the bank");
  if (payment.status !== "pending") return fail(CLOSED);
  if (payment.providerRef !== challengeRef(payment)) return fail("Enter the card details first");
  if (await isCardPaused(payment.userId)) return fail(CARD_PAUSED);
  if (code === TEST_BANK_CODE) return approve(payment);
  const attempts = await claimAttempt(payment.id, MAX_CARD_ATTEMPTS);
  if (!attempts) return fail(CLOSED);

  if (attempts < MAX_CARD_ATTEMPTS) {
    await recordDecline(payment, "Wrong bank code");

    return fail("Wrong bank code");
  }

  return decline(payment, attempts, "Wrong bank code");
}
