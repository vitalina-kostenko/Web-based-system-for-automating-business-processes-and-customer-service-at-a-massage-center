"use client";

import type { ActionMessage } from "@/shared/interfaces";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
type FormMessageProps = { message: ActionMessage; size?: "xs" | "sm" };

// component
export function FormMessage({ message, size = "sm" }: FormMessageProps) {
  const t = useT();
  if (!message) return null;
  // return
  return (
    <p className={cn(size === "xs" ? "text-xs" : "text-sm", message.ok ? "font-medium text-brand" : "text-danger")}>{t(message.text)}</p>
  );
}
