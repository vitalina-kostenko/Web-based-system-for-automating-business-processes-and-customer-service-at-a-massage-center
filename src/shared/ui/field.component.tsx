"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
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
  const inputId = useId();
  const [visible, setVisible] = useState(false);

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

  if (props.type === "password") {
    return (
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-sm font-medium">{t(label)}</label>
        <div className="relative">
          <input {...props} id={inputId} type={visible ? "text" : "password"} spellCheck={false} autoCapitalize="none" className={cn("input pr-12", className)} />
          <button
            type="button"
            aria-label={t(visible ? "Hide the password" : "Show the password")}
            aria-pressed={visible}
            aria-controls={inputId}
            className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg"
            onClick={() => setVisible((state) => !state)}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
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
