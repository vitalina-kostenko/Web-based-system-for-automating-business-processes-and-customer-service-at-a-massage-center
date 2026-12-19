"use client";

import { ErrorPage } from "@/modules/error";

export default function DashboardError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPage {...props} scope="dashboard" />;
}
