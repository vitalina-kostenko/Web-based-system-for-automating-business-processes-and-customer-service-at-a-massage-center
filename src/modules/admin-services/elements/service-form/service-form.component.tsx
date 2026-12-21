import { Field, Card } from "@/shared/ui";
import { createServiceAction } from "@/features/manage-service/api/manage-service.actions";
import { getT } from "@/shared/i18n/get-t.server";

// component
const ServiceFormComponent = async () => {
  const t = await getT();

  // return
  return (
    <Card as="form" className="grid gap-4 sm:grid-cols-2" action={createServiceAction}>
      <Field label={t("Title")} placeholder={t("For example, Neck massage")} name="name" required minLength={2} />
      <Field label={t("Category")} placeholder={t("For example, Classic")} name="category" required defaultValue="Classic" />
      <Field label={t("Duration (min)")} placeholder="60" name="durationMin" type="number" min={15} step={15} required defaultValue={60} />
      <Field label={t("Price (₴)")} placeholder="800" name="price" type="number" min={1} required defaultValue={800} />
      <div className="sm:col-span-2">
        <Field label={t("Description")} placeholder={t("In brief: what the service includes")} name="description" />
      </div>
      <button className="btn-primary sm:w-fit">{t("Add a service")}</button>
    </Card>
  );
};

export default ServiceFormComponent;
