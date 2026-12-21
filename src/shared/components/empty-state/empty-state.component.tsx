import type { ReactNode, FC } from "react";
import { Card } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { children: ReactNode; align?: "start" | "center"; className?: string }

// component
const EmptyStateComponent: FC<Readonly<IProps>> = (props) => {
  const { children, align = "start", className } = props;

  // return
  return (
    <Card as="p" className={cn("text-sm text-muted", align === "center" && "text-center", className)}>
      {children}
    </Card>
  );
};

export default EmptyStateComponent;
