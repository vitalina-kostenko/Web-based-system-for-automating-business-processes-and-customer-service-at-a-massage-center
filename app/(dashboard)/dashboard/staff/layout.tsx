import type { ReactNode } from "react";
import { requireStaff } from "@/shared/services/auth/session.service";

// interface
interface IProps {
  children: ReactNode;
}

// page
export default async function StaffLayout({ children }: IProps) {
  await requireStaff();
  return children;
}
