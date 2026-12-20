import type { ReactNode } from "react";
import { Card } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { children: ReactNode; align?: "start" | "center"; className?: string }

// component
function EmptyStateComponent({ children, align = "start", className }: IProps) {
  // return
  return (
    <Card as="p" className={cn("text-sm text-muted", align === "center" && "text-center", className)}>
      {children}
    </Card>
  );
}

export default EmptyStateComponent;
