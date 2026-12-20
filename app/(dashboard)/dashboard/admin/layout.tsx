import type { ReactNode } from "react";
import { requireAdmin } from "@/shared/services/auth/session.service";

// interface
interface IProps {
  children: ReactNode;
}

// page
export default async function AdminLayout({ children }: IProps) {
  await requireAdmin();
  return children;
}
