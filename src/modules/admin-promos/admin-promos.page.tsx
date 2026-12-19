import { listPromoCodes } from "@/entities/promo";
import { PromoForm, PromoToggle } from "@/features/manage-promo";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { Badge } from "@/shared/ui";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";

// component
export async function AdminPromosPage() {
  const t = await getT();
  const locale = await getLocale();
  await requireAdmin();
  const promos = await listPromoCodes();
  // return
  return (
    <div className="space-y-6">
      <h1 className="page-title">{t("Промокоди")}</h1>
      <PromoForm />
      <ul className="grid gap-3 md:grid-cols-2">
        {promos.map((promo) => (
          <li key={promo.id} className="card flex items-center justify-between gap-3">
            <div>
              <p className="font-mono font-semibold">{t(promo.code)}</p>
              <p className="text-sm text-muted">
                {promo.kind === "percent" ? `${promo.value}%` : `${promo.value} ₴`} {t("· використано")}{" "}{promo.usedCount}
                {promo.maxUses ? t(" з {maxUses}", { maxUses: promo.maxUses }) : ""}
                {promo.expiresAt ? t(" · до {v1}", { v1: promo.expiresAt.toLocaleDateString(localeTags[locale]) }) : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={promo.active ? "success" : "neutral"}>{promo.active ? t("Активний") : t("Вимкнений")}</Badge>
              <PromoToggle id={promo.id} active={promo.active} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
