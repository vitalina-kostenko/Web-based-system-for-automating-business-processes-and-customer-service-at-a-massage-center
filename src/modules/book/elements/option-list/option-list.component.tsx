"use client";

import type { FC } from "react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
interface IOption { id: string; title: string; hint?: string }

interface IProps {
  options: IOption[];
  value: string;
  onChange: (id: string) => void;
}

// component
const OptionListComponent: FC<Readonly<IProps>> = (props) => {
  const { options, value, onChange } = props;
  const t = useT();

  // return
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "rounded-xl border p-3 text-left transition",
            value === option.id ? "border-brand bg-soft" : "border-border hover:bg-soft",
          )}
        >
          <span className="block text-sm font-medium">{t(option.title)}</span>
          {option.hint && <span className="text-xs text-muted">{t(option.hint)}</span>}
        </button>
      ))}
    </div>
  );
};

export default OptionListComponent;
