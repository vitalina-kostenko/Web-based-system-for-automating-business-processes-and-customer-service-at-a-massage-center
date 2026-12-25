"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/shared/interfaces";
import { toast } from "@/shared/ui/toaster.component";

// utils
const isRedirect = (error: unknown) => String((error as { digest?: string } | null)?.digest ?? "").startsWith("NEXT_REDIRECT");

// hook
export function useActionToast() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, success: string, onSuccess?: () => void) {
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return toast.error(result.error);
        toast.success(success);
        onSuccess?.();
        router.refresh();
      } catch (error) {
        if (isRedirect(error)) throw error;
        toast.error("Could not save. Check the connection and try again.");
      }
    });
  }

  return { pending, run };
}
