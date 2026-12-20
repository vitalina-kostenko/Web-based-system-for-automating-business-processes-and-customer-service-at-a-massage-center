import type { ReactNode } from "react";
import { AppLayout } from "@/modules/layout";
import { requireUser } from "@/shared/services/auth/session.service";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <AppLayout variant="dashboard" user={user}>
      {children}
    </AppLayout>
  );
}
