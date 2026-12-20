import type { ReactNode } from "react";
import { AppLayoutComponent } from "@/modules/layout";
import { requireUser } from "@/shared/services/auth/session.service";

export const dynamic = "force-dynamic";

// interface
interface IProps {
  children: ReactNode;
}

// page
export default async function Layout({ children }: IProps) {
  const user = await requireUser();
  return (
    <AppLayoutComponent variant="dashboard" user={user}>
      {children}
    </AppLayoutComponent>
  );
}
