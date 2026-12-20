"use client";

import { ErrorPageComponent } from "@/modules/error";

// page
export default function DashboardError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPageComponent {...props} scope="dashboard" />;
}
