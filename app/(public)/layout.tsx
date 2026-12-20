import type { ReactNode } from "react";
import { AppLayout } from "@/modules/layout";

export default function Layout({ children }: { children: ReactNode }) {
  return <AppLayout variant="public">{children}</AppLayout>;
}
