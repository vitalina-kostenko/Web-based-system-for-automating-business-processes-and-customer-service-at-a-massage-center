"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

// component
export function Field({ label, className, ...props }: FieldProps) {
  const t = useT();
  // return
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{t(label)}</span>
      <input className={cn("input", className)} {...props} />
    </label>
  );
}
