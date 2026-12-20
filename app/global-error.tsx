"use client";

import { ErrorPageComponent } from "@/modules/error";
import "@/app/styles/globals.css";

// page
export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="uk">
      <body>
        <ErrorPageComponent {...props} />
      </body>
    </html>
  );
}
