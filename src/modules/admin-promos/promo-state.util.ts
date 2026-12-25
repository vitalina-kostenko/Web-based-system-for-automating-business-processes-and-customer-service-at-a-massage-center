// interface
interface IPromo { active: boolean; expiresAt: Date | null; maxUses: number | null; usedCount: number }

export function promoState(promo: IPromo, now = new Date()) {
  if (!promo.active) return "disabled";
  if (promo.expiresAt && promo.expiresAt < now) return "expired";
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return "used";

  return "active";
}
