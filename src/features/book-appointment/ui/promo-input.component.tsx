import { getT } from "@/shared/i18n/get-t.server";// interface
type PromoInputProps = {
  code: string;
  onCode: (value: string) => void;
  onApply: () => void;
  applied: boolean;
  error: string;
  disabled: boolean;
};

// component
export async function PromoInput({ code, onCode, onApply, applied, error, disabled }: PromoInputProps) {
  const t = await getT();
  // return
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => onCode(e.target.value.toUpperCase())}
          placeholder={t("Промокод")}
          className="input font-mono"
        />
        <button type="button" className="btn-outline" disabled={disabled || !code} onClick={onApply}>
          {t("Застосувати")}</button>
      </div>
      {applied && <p className="text-sm text-brand">{t("Промокод застосовано")}</p>}
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </div>
  );
}
