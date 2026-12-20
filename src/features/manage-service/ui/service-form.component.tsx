import { Field, Card } from "@/shared/ui";
import { createServiceAction } from "@/features/manage-service/api/manage-service.actions";
import { getT } from "@/shared/i18n/get-t.server";

// component
async function ServiceFormComponent() {
  const t = await getT();
  // return
  return (
    <Card as="form" className="grid gap-4 sm:grid-cols-2" action={createServiceAction}>
      <Field label={t("Назва")} placeholder={t("Наприклад, Масаж шиї")} name="name" required minLength={2} />
      <Field label={t("Категорія")} placeholder={t("Наприклад, Класичний")} name="category" required defaultValue="Класичний" />
      <Field label={t("Тривалість (хв)")} placeholder="60" name="durationMin" type="number" min={15} step={15} required defaultValue={60} />
      <Field label={t("Ціна (₴)")} placeholder="800" name="price" type="number" min={1} required defaultValue={800} />
      <div className="sm:col-span-2">
        <Field label={t("Опис")} placeholder={t("Коротко: що входить у послугу")} name="description" />
      </div>
      <button className="btn-primary sm:w-fit">{t("Додати послугу")}</button>
    </Card>
  );
}

export default ServiceFormComponent;
