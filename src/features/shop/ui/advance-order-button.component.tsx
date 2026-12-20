"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceOrderAction } from "../api/shop.actions";
import { useT } from "@/shared/i18n";

export function AdvanceOrderButton({ orderId, to, label }: { orderId: string; to: "ready" | "completed"; label: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  // return
  return (
    <span className="inline-flex flex-col items-end">
      <button
        className="btn-outline px-3 py-1 text-xs"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await advanceOrderAction({ orderId, to });
            if (!result.ok) setError(result.error);
            router.refresh();
          })
        }
      >
        {t(label)}
      </button>
      {error && <span className="text-xs text-danger">{t(error)}</span>}
    </span>
  );
}
