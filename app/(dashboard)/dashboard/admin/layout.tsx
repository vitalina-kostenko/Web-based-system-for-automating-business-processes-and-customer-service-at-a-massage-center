import type { ReactNode } from "react";
import { requireAdmin } from "@/shared/services/auth/session.service";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
