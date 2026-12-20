import type { ReactNode } from "react";
import { Card, PageTitle } from "@/shared/ui";

// interface
interface IProps { title: string; subtitle: string; children: ReactNode }

// component
function AuthCardComponent({ title, subtitle, children }: IProps) {
  // return
  return (
    <Card className="w-full max-w-md space-y-5">
      <div>
        <PageTitle>{title}</PageTitle>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      {children}
    </Card>
  );
}

export default AuthCardComponent;
