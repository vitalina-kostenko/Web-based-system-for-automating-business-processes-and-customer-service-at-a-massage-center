import { TOPUP_BONUS_FROM, TOPUP_BONUS_PERCENT } from "@/shared/config/wellness.config";

/** Бонус за поповнення: від 3000 ₴ нараховуємо +5%. */
export function topupBonus(amount: number) {
  return amount >= TOPUP_BONUS_FROM ? Math.round((amount * TOPUP_BONUS_PERCENT) / 100) : 0;
}
