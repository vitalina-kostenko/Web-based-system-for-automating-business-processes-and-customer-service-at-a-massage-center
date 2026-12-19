"use client";

import { ErrorPage } from "@/modules/error";
import "@/app/styles/globals.css";

export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="uk">
      <body>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
