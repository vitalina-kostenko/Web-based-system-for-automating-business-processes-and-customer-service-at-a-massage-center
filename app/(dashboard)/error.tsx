"use client";

import type { FC } from "react";

import { ErrorModule } from "@/modules/error";

// interface
interface IProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// page
const DashboardError: FC<Readonly<IProps>> = (props) => {
  return <ErrorModule error={props.error} reset={props.reset} scope="dashboard" />;
};

export default DashboardError;
