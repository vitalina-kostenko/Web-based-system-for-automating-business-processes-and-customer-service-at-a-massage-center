import type { ReactNode } from "react";
import { AppLayoutComponent } from "@/modules/layout";

// interface
interface IProps {
  children: ReactNode;
}

// page
export default function Layout({ children }: IProps) {
  return <AppLayoutComponent variant="auth">{children}</AppLayoutComponent>;
}
