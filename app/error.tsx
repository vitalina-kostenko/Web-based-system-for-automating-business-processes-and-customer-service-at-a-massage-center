"use client";

import type { FC } from "react";

import { ErrorModule } from "@/modules/error";

// interface
interface IProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// page
const Error: FC<Readonly<IProps>> = (props) => {
  return <ErrorModule error={props.error} reset={props.reset} />;
};

export default Error;
