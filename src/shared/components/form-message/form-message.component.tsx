"use client";

import type { FC } from "react";
import type { ActionMessage } from "@/shared/interfaces";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { message: ActionMessage; size?: "xs" | "sm" }

// component
const FormMessageComponent: FC<Readonly<IProps>> = (props) => {
  const { message, size = "sm" } = props;
  const t = useT();
  if (!message) return null;

  // return
  return (
    <p className={cn(size === "xs" ? "text-xs" : "text-sm", message.ok ? "font-medium text-brand" : "text-danger")}>{t(message.text)}</p>
  );
};

export default FormMessageComponent;
