"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceOrderAction, updatePartnerAction, updateProductAction } from "../api/shop.actions";
import { useT } from "@/shared/i18n";

type Status = { ok: boolean; text: string } | undefined;

export function AdvanceOrderButton({ orderId, to, label }: { orderId: string; to: "ready" | "completed"; label: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  // return
  return (
    <span className="inline-flex flex-col items-end">
      <button
        className="btn-outline px-3 py-1 text-xs"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await advanceOrderAction({ orderId, to });
            if (!result.ok) setError(result.error);
            router.refresh();
          })
        }
      >
        {t(label)}
      </button>
      {error && <span className="text-xs text-danger">{t(error)}</span>}
    </span>
  );
}

type ProductEdit = { id: string; price: number; stock: number; partnerUrl: string; active: boolean; giftable: boolean; usedInSessions: boolean };

export function ProductAdminForm({ product }: { product: ProductEdit }) {
  const t = useT();
  const [form, setForm] = useState(product);
  const [status, setStatus] = useState<Status>();
  const [pending, startTransition] = useTransition();
  const flag = (key: "active" | "giftable" | "usedInSessions", label: string) => (
    <label className="flex items-center gap-1.5 text-xs">
      <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} /> {t(label)}
    </label>
  );
  // return
  return (
    <form
      className="grid gap-2 sm:grid-cols-[90px_90px_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await updateProductAction(form);
          setStatus(result.ok ? { ok: true, text: result.message ?? t("Збережено") } : { ok: false, text: result.error });
        });
      }}
    >
      <label className="text-xs text-muted">
        {t("Ціна, ₴")}<input className="input mt-1" type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
      </label>
      <label className="text-xs text-muted">
        {t("Залишок")}<input className="input mt-1" type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
      </label>
      <label className="text-xs text-muted">
        {t("Посилання на сайт партнера (https://)")}<input className="input mt-1" value={form.partnerUrl} placeholder="https://…" onChange={(e) => setForm({ ...form, partnerUrl: e.target.value.trim() })} />
      </label>
      <button className="btn-primary px-3 py-2 text-sm" disabled={pending}>
        {t("Зберегти")}</button>
      <div className="flex flex-wrap gap-3 sm:col-span-4">
        {flag("active", t("У продажу"))}
        {flag("usedInSessions", t("Використовуємо на сеансах"))}
        {flag("giftable", t("Можна обрати подарунком"))}
        {status && <span className={status.ok ? "text-xs text-brand" : "text-xs text-danger"}>{t(status.text)}</span>}
      </div>
    </form>
  );
}

type PartnerEdit = { id: string; name: string; website: string; description: string; isOfficial: boolean; demo: boolean };

export function PartnerAdminForm({ partner }: { partner: PartnerEdit }) {
  const t = useT();
  const [form, setForm] = useState(partner);
  const [status, setStatus] = useState<Status>();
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
