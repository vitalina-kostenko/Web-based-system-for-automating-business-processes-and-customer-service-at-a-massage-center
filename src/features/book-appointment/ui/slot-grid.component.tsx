"use client";

import { cn } from "@/shared/utils/cn.util";
import { formatTime } from "@/shared/utils/format.util";
import { useT, useLocale, localeTags } from "@/shared/i18n";

// interface
type SlotGridProps = {
  slots: string[];
  value: string;
  onChange: (iso: string) => void;
};

// component
export function SlotGrid({ slots, value, onChange }: SlotGridProps) {
  const locale = useLocale();
  const t = useT();
  if (slots.length === 0) {
    return <p className="text-sm text-muted">{t("Немає вільного часу на цю дату")}</p>;
  }
  // return
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {slots.map((iso) => (
        <button
          key={iso}
          type="button"
          onClick={() => onChange(iso)}
          className={cn(
            "h-10 rounded-xl border text-sm transition",
            value === iso ? "border-brand bg-brand text-white dark:text-bg" : "border-border hover:bg-soft",
          )}
        >
          {formatTime(new Date(iso), localeTags[locale])}
        </button>
      ))}
    </div>
  );
}
