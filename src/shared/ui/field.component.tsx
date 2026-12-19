import type { InputHTMLAttributes } from "react";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

// component
export async function Field({ label, className, ...props }: FieldProps) {
  const t = await getT();
  // return
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{t(label)}</span>
      <input className={cn("input", className)} {...props} />
    </label>
  );
}
