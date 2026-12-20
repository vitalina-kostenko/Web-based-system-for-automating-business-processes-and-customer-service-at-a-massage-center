import type { ReactNode } from "react";
import { Card, PageTitle } from "@/shared/ui";

// interface
type AuthCardProps = { title: string; subtitle: string; children: ReactNode };

// component
export function AuthCard({ title, subtitle, children }: AuthCardProps) {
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
