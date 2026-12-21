"use client";

import type { FC } from "react";
import { cn } from "@/shared/utils/cn.util";
import { formatTime } from "@/shared/utils/format.util";
import { useT, useLocale, LOCALE_TAGS } from "@/shared/i18n";

// interface
interface IProps {
  slots: string[];
  value: string;
  onChange: (iso: string) => void;
}

// component
const SlotGridComponent: FC<Readonly<IProps>> = (props) => {
  const { slots, value, onChange } = props;
  const locale = useLocale();
  const t = useT();

  if (slots.length === 0) {
    return <p className="text-sm text-muted">{t("No free time on this date")}</p>;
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
          {formatTime(new Date(iso), LOCALE_TAGS[locale])}
        </button>
      ))}
    </div>
  );
};

export default SlotGridComponent;
