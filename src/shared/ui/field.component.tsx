"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";
import { DatePicker } from "@/shared/ui/date-picker.component";

// interface
type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

// component
export function Field({ label, className, ...props }: FieldProps) {
  const t = useT();

  if (props.type === "date") {
    return (
      <div className="block space-y-1.5">
        <span className="text-sm font-medium">{t(label)}</span>
        <DatePicker
          name={props.name}
          defaultValue={typeof props.defaultValue === "string" ? props.defaultValue : undefined}
          min={typeof props.min === "string" ? props.min : undefined}
          max={typeof props.max === "string" ? props.max : undefined}
          placeholder={props.placeholder}
          disabled={props.disabled}
          className={className}
        />
      </div>
    );
  }

  // return
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{t(label)}</span>
      <input className={cn("input", className)} {...props} />
    </label>
  );
}
