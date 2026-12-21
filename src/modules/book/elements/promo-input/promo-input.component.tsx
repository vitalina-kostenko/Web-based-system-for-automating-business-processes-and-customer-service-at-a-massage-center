"use client";

import type { FC } from "react";
import { useT } from "@/shared/i18n";// interface

interface IProps {
  code: string;
  onCode: (value: string) => void;
  onApply: () => void;
  applied: boolean;
  error: string;
  disabled: boolean;
}

// component
const PromoInputComponent: FC<Readonly<IProps>> = (props) => {
  const { code, onCode, onApply, applied, error, disabled } = props;
  const t = useT();

  // return
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => onCode(e.target.value.toUpperCase())}
          placeholder={t("Promo code")}
          className="input font-mono"
        />
        <button type="button" className="btn-outline" disabled={disabled || !code} onClick={onApply}>
          {t("Apply")}</button>
      </div>
      {applied && <p className="text-sm text-brand">{t("Promo code applied")}</p>}
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </div>
  );
};

export default PromoInputComponent;
