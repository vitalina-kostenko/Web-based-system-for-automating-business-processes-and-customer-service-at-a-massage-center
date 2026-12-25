"use client";

import { useState, type FormEvent } from "react";
import { Field, Card } from "@/shared/ui";
import { createServiceAction } from "@/features/manage-service/api/manage-service.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";

// component
const ServiceFormComponent = () => {
  const t = useT();
  const { pending, run } = useActionToast();
  const [version, setVersion] = useState(0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => createServiceAction(form), "Service added", () => setVersion((value) => value + 1));
  }

  // return
  return (
    <Card as="form" className="grid gap-4 sm:grid-cols-2" onSubmit={submit} key={version}>
      <Field label={t("Title")} placeholder={t("For example, Neck massage")} name="name" required minLength={2} />
      <Field label={t("Category")} placeholder={t("For example, Classic")} name="category" required defaultValue="Classic" />
      <Field label={t("Duration (min)")} placeholder="60" name="durationMin" type="number" min={15} step={15} required defaultValue={60} />
      <Field label={t("Price (₴)")} placeholder="800" name="price" type="number" min={1} required defaultValue={800} />
      <div className="sm:col-span-2">
        <Field label={t("Description")} placeholder={t("In brief: what the service includes")} name="description" />
      </div>
      <button disabled={pending} className="btn-primary sm:w-fit">{t("Add a service")}</button>
    </Card>
  );
};

export default ServiceFormComponent;
