import { Field, Select, Card } from "@/shared/ui";
import { createPromoAction } from "@/features/manage-promo/api/manage-promo.actions";
import { getT } from "@/shared/i18n/get-t.server";

// component
async function PromoFormComponent() {
  const t = await getT();
  // return
  return (
    <Card as="form" className="grid gap-4 sm:grid-cols-2" action={createPromoAction}>
      <Field label={t("Код")} name="code" required minLength={3} maxLength={20} placeholder="SPRING10" />
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("Тип знижки")}</span>
        <Select name="kind" defaultValue="percent">
          <option value="percent">{t("Відсоток (%)")}</option>
          <option value="fixed">{t("Сума (₴)")}</option>
        </Select>
      </label>
      <Field label={t("Значення")} placeholder={t("Наприклад, 10")} name="value" type="number" min={1} required defaultValue={10} />
      <Field label={t("Ліміт використань")} name="maxUses" type="number" min={1} placeholder={t("Без ліміту")} />
      <Field label={t("Діє до")} name="expiresAt" type="date" />
      <div className="flex items-end">
        <button className="btn-primary">{t("Створити промокод")}</button>
      </div>
    </Card>
  );
}

export default PromoFormComponent;
