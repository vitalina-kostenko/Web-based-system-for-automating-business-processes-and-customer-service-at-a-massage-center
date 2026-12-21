export type ProductCategory = "oil" | "candle" | "clothing" | "self_massage" | "care";
export type OrderStatus = "awaiting_payment" | "paid" | "ready" | "completed" | "cancelled";

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  oil: "Oils",
  candle: "Candles",
  clothing: "Apparel",
  self_massage: "For self-massage",
  care: "Care",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid, preparing",
  ready: "Ready for pickup",
  completed: "Picked up",
  cancelled: "Cancelled",
};

export const GIFT_MILESTONES = [30, 100] as const;
export const MAX_ORDER_QTY = 5;

export function pendingGifts(reached: number[], claimed: number[]) {
  return GIFT_MILESTONES.filter((m) => reached.includes(m) && !claimed.includes(m));
}

export function cancelOutcome(status: OrderStatus, paidWith: "wallet" | "card" | "gift") {
  if (status === "completed" || status === "cancelled") return { allowed: false as const };
  const paid = status !== "awaiting_payment";

  return { allowed: true as const, refund: paid && paidWith !== "gift" };
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { paid: "ready", ready: "completed" };

export function canAdvance(from: OrderStatus, to: OrderStatus) {
  return NEXT_STATUS[from] === to;
}

export function safePartnerUrl(url: string | null | undefined) {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}
