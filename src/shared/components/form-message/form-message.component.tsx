"use client";

import type { ActionMessage } from "@/shared/interfaces";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { message: ActionMessage; size?: "xs" | "sm" }

// component
function FormMessageComponent({ message, size = "sm" }: IProps) {
  const t = useT();
  if (!message) return null;
  // return
  return (
    <p className={cn(size === "xs" ? "text-xs" : "text-sm", message.ok ? "font-medium text-brand" : "text-danger")}>{t(message.text)}</p>
  );
}

export default FormMessageComponent;
