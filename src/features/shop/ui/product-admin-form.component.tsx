"use client";

import { useState, useTransition } from "react";
import { updateProductAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";

// interface
interface IProductEdit { id: string; price: number; stock: number; partnerUrl: string; active: boolean; giftable: boolean; usedInSessions: boolean }

// constant
const PRODUCT_FIELDS: { key: "price" | "stock" | "partnerUrl"; label: string; numeric?: boolean; placeholder?: string }[] = [
  { key: "price", label: "Ціна, ₴", numeric: true },
  { key: "stock", label: "Залишок", numeric: true },
  { key: "partnerUrl", label: "Посилання на сайт партнера (https://)", placeholder: "https://…" },
];

const PRODUCT_FLAGS: { key: "active" | "usedInSessions" | "giftable"; label: string }[] = [
  { key: "active", label: "У продажу" },
  { key: "usedInSessions", label: "Використовуємо на сеансах" },
  { key: "giftable", label: "Можна обрати подарунком" },
];

// interface
interface IProps { product: IProductEdit }

// component
function ProductAdminFormComponent({ product }: IProps) {
  const t = useT();
  const [form, setForm] = useState(product);
  const [status, setStatus] = useState<ActionMessage>();
  const [pending, startTransition] = useTransition();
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
      {PRODUCT_FIELDS.map(({ key, label, numeric, placeholder }) => (
        <label key={key} className="text-xs text-muted">
          {t(label)}
          <input
            className="input mt-1"
            type={numeric ? "number" : "text"}
            min={numeric ? 0 : undefined}
            value={form[key]}
            placeholder={placeholder}
            onChange={(e) => setForm({ ...form, [key]: numeric ? Number(e.target.value) : e.target.value.trim() })}
          />
        </label>
      ))}
      <button className="btn-primary px-3 py-2 text-sm" disabled={pending}>
        {t("Зберегти")}</button>
      <div className="flex flex-wrap gap-3 sm:col-span-4">
        {PRODUCT_FLAGS.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} /> {t(label)}
          </label>
        ))}
        {status && <span className={status.ok ? "text-xs text-brand" : "text-xs text-danger"}>{t(status.text)}</span>}
      </div>
    </form>
  );
}

export default ProductAdminFormComponent;
