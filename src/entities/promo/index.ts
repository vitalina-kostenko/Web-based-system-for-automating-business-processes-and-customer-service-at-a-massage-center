export { applyPromo, checkPromo, type IPromoRule } from "@/entities/promo/lib/promo.util";

export {
  findPromoByCode,
  listPromoCodes,
  promoUsageByCode,
  promoUsageTotals,
  recentPromoUses,
  type IPromoUsage,
  type IPromoUse,
} from "@/entities/promo/api/promo.queries";
