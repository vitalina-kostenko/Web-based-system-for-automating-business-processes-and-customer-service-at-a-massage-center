import type { ComponentPropsWithRef, ElementType } from "react";
import { cn } from "@/shared/utils/cn.util";

// interface
type CardProps<T extends ElementType> = { as?: T } & Omit<ComponentPropsWithRef<T>, "as">;

// component
export function Card<T extends ElementType = "div">({ as, className, ...props }: CardProps<T>) {
  const Tag: ElementType = as ?? "div";

  // return
  return <Tag className={cn("card", className)} {...props} />;
}
