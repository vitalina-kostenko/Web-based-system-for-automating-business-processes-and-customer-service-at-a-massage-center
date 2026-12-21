"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionMessage, type ActionResult } from "@/shared/interfaces";

// hook
export function useShopAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<ActionMessage>();

  function run(action: () => Promise<ActionResult<{ redirect?: string }>>, success: string) {
    setMessage(undefined);

    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      if (result.redirect) return router.push(result.redirect);
      setMessage({ ok: true, text: success });
      router.refresh();
    });
  }

  return { pending, message, run };
}
