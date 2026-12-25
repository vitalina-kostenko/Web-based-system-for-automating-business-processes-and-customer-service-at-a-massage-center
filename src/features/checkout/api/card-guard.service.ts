import { notify } from "@/entities/notification";
import type { PaymentRow } from "@/entities/payment";
import { audit } from "@/shared/services/audit/audit.service";
import { isLimited, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";

// constant
const DECLINE_LIMIT = 10;

const DECLINE_WINDOW_SEC = 86_400;

export const CARD_PAUSED = "Card payments are paused for a day because of many declined attempts. You can pay from the wallet or at the centre.";

// utils
const declineKey = (userId: string) => `card-declines:${userId}`;

export const isCardPaused = (userId: string) => isLimited(declineKey(userId), DECLINE_LIMIT, DECLINE_WINDOW_SEC);

export async function recordDecline(payment: PaymentRow, reason: string) {
  const target = { type: "payment", id: payment.id };
  await audit({ id: payment.userId }, "payment.declined", target, { reason, amount: payment.amount });
  await rateLimit(declineKey(payment.userId), DECLINE_LIMIT, DECLINE_WINDOW_SEC);
  if (!(await isCardPaused(payment.userId))) return;
  await audit({ id: payment.userId }, "payment.paused", target);

  await notify(payment.userId, "Card payments are paused", "There were many declined card attempts in your account. If it was not you, change your password.", {
    link: "/dashboard/profile",
    linkLabel: "Open profile",
  }).catch(() => undefined);
}
