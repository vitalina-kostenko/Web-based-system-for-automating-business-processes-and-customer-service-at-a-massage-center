export type ProductCategory = "oil" | "candle" | "clothing" | "self_massage" | "care";
export type OrderStatus = "awaiting_payment" | "paid" | "ready" | "completed" | "cancelled";

export const categoryLabels: Record<ProductCategory, string> = {
  oil: "Масла",
  candle: "Свічки",
  clothing: "Одяг",
  self_massage: "Для самомасажу",
  care: "Догляд",
};

export const orderStatusLabels: Record<OrderStatus, string> = {
  awaiting_payment: "Очікує оплату",
  paid: "Оплачено, збираємо",
  ready: "Готово до видачі",
  completed: "Видано",
  cancelled: "Скасовано",
};

/** Подарунок від партнера за серію звичок: на цих віхах клієнт обирає один товар безкоштовно. */
export const GIFT_MILESTONES = [30, 100] as const;
export const MAX_ORDER_QTY = 5;

/** Віхи, за які подарунок уже заслужено, але ще не обрано. */
export function pendingGifts(reached: number[], claimed: number[]) {
  return GIFT_MILESTONES.filter((m) => reached.includes(m) && !claimed.includes(m));
}

/** Скасувати можна поки замовлення не видане; гроші повертаються, лише якщо оплату отримано. */
export function cancelOutcome(status: OrderStatus, paidWith: "wallet" | "card" | "gift") {
  if (status === "completed" || status === "cancelled") return { allowed: false as const };
  const paid = status !== "awaiting_payment";
  return { allowed: true as const, refund: paid && paidWith !== "gift" };
}

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = { paid: "ready", ready: "completed" };
/** Адміністратор просуває замовлення лише вперед: оплачено → готово → видано. */
export function canAdvance(from: OrderStatus, to: OrderStatus) {
  return nextStatus[from] === to;
}

/** Партнерські посилання відкриваємо лише https (без javascript:, http тощо). */
export function safePartnerUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}
