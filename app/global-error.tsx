"use client";

import type { FC } from "react";

import { ErrorModule } from "@/modules/error";
import "@/app/styles/globals.css";

// interface
interface IProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// page
const GlobalError: FC<Readonly<IProps>> = (props) => {
  return (
    <html lang="uk">
      <body>
        <ErrorModule error={props.error} reset={props.reset} />
      </body>
    </html>
  );
};

export default GlobalError;
