import type { ReactNode } from "react";
import { requireStaff } from "@/shared/services/auth/session.service";

export default async function StaffLayout({ children }: { children: ReactNode }) {
  await requireStaff();
  return children;
}
