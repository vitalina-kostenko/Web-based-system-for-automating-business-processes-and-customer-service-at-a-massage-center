"use client";

import { useState, useTransition } from "react";
import { updatePartnerAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";

// interface
interface IPartnerEdit { id: string; name: string; website: string; description: string; isOfficial: boolean; demo: boolean }
// interface
interface IProps { partner: IPartnerEdit }

// component
function PartnerAdminFormComponent({ partner }: IProps) {
  const t = useT();
  const [form, setForm] = useState(partner);
  const [status, setStatus] = useState<ActionMessage>();
  const [pending, startTransition] = useTransition();
  // return
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await updatePartnerAction({ id: form.id, name: form.name, website: form.website, description: form.description, isOfficial: form.isOfficial });
          setStatus(result.ok ? { ok: true, text: result.message ?? t("Збережено") } : { ok: false, text: result.error });
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-muted">
          {t("Назва")}<input className="input mt-1" placeholder={t("Наприклад, Олія для масажу")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="text-xs text-muted">
          {t("Сайт (https://)")}<input className="input mt-1" value={form.website} placeholder="https://…" onChange={(e) => setForm({ ...form, website: e.target.value.trim() })} />
        </label>
      </div>
      <label className="block text-xs text-muted">
        {t("Опис для клієнтів")}<textarea className="input mt-1 min-h-20" placeholder={t("Коротко: склад, для кого, як користуватись")} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.isOfficial} onChange={(e) => setForm({ ...form, isOfficial: e.target.checked })} />
        {t("Показувати на головній як офіційного партнера (лише за підписаною угодою)")}</label>
      {form.demo && <p className="text-xs text-warn">{t("Це демо-партнер: на сайті він позначений «демо». Замініть дані реальними після підписання угоди.")}</p>}
      <div className="flex items-center gap-3">
        <button className="btn-primary px-4 py-2 text-sm" disabled={pending}>
          {t("Зберегти")}</button>
        {status && <span className={status.ok ? "text-xs text-brand" : "text-xs text-danger"}>{t(status.text)}</span>}
      </div>
    </form>
  );
}

export default PartnerAdminFormComponent;
