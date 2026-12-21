import { Field, Select, Card } from "@/shared/ui";
import { createPromoAction } from "@/features/manage-promo/api/manage-promo.actions";
import { getT } from "@/shared/i18n/get-t.server";

// component
const PromoFormComponent = async () => {
  const t = await getT();

  // return
  return (
    <Card as="form" className="grid gap-4 sm:grid-cols-2" action={createPromoAction}>
      <Field label={t("Code")} name="code" required minLength={3} maxLength={20} placeholder="SPRING10" />
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("Discount type")}</span>
        <Select name="kind" defaultValue="percent">
          <option value="percent">{t("Percentage (%)")}</option>
          <option value="fixed">{t("Amount (₴)")}</option>
        </Select>
      </label>
      <Field label={t("Value")} placeholder={t("For example, 10")} name="value" type="number" min={1} required defaultValue={10} />
      <Field label={t("Usage limit")} name="maxUses" type="number" min={1} placeholder={t("No limit")} />
      <Field label={t("Valid until")} name="expiresAt" type="date" />
      <div className="flex items-end">
        <button className="btn-primary">{t("Create promo code")}</button>
      </div>
    </Card>
  );
};

export default PromoFormComponent;
