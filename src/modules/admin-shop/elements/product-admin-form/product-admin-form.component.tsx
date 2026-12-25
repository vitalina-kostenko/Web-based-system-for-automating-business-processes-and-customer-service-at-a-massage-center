"use client";

import { useState, type FC } from "react";
import { updateProductAction } from "@/features/shop/api/shop.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";
import { PRODUCT_FIELDS, PRODUCT_FLAGS } from "@/modules/admin-shop/elements/product-admin-form/product-admin-form.constants";

// interface
interface IProductEdit { id: string; price: number; stock: number; partnerUrl: string; active: boolean; giftable: boolean; usedInSessions: boolean }

// constant
// interface
interface IProps { product: IProductEdit }

// component
const ProductAdminFormComponent: FC<Readonly<IProps>> = (props) => {
  const { product } = props;
  const t = useT();
  const [form, setForm] = useState(product);
  const { pending, run } = useActionToast();

  // return
  return (
    <form
      className="grid gap-2 sm:grid-cols-[90px_90px_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();

        run(() => updateProductAction(form), "Saved");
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
        {t("Save")}</button>
      <div className="flex flex-wrap gap-3 sm:col-span-4">
        {PRODUCT_FLAGS.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} /> {t(label)}
          </label>
        ))}
      </div>
    </form>
  );
};

export default ProductAdminFormComponent;
