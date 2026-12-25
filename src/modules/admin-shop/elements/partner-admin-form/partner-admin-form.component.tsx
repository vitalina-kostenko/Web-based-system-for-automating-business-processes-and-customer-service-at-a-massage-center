"use client";

import { useState, type FC } from "react";
import { updatePartnerAction } from "@/features/shop/api/shop.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";

// interface
interface IPartnerEdit { id: string; name: string; website: string; description: string; isOfficial: boolean; demo: boolean }

// interface
interface IProps { partner: IPartnerEdit }

// component
const PartnerAdminFormComponent: FC<Readonly<IProps>> = (props) => {
  const { partner } = props;
  const t = useT();
  const [form, setForm] = useState(partner);
  const { pending, run } = useActionToast();

  // return
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();

        run(() => updatePartnerAction({ id: form.id, name: form.name, website: form.website, description: form.description, isOfficial: form.isOfficial }), "Saved");
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-muted">
          {t("Title")}<input className="input mt-1" placeholder={t("For example, Massage oil")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="text-xs text-muted">
          {t("Website (https://)")}<input className="input mt-1" value={form.website} placeholder="https://…" onChange={(e) => setForm({ ...form, website: e.target.value.trim() })} />
        </label>
      </div>
      <label className="block text-xs text-muted">
        {t("Description for clients")}<textarea className="input mt-1 min-h-20" placeholder={t("In brief: ingredients, who it is for, how to use it")} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.isOfficial} onChange={(e) => setForm({ ...form, isOfficial: e.target.checked })} />
        {t("Show on the home page as an official partner (only with a signed agreement)")}</label>
      {form.demo && <p className="text-xs text-warn">{t("This is a demo partner: it is marked \"demo\" on the site. Replace the data with real information after signing the agreement.")}</p>}
      <div className="flex items-center gap-3">
        <button className="btn-primary px-4 py-2 text-sm" disabled={pending}>
          {t("Save")}</button>
      </div>
    </form>
  );
};

export default PartnerAdminFormComponent;
