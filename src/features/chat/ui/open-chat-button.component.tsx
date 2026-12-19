"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { openMasterChatAction, openSupportChatAction } from "../api/chat.actions";

// component
export function OpenChatButton({ target, label = "Написати" }: { target: { kind: "support" } | { kind: "master"; masterId: string }; label?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function open() {
    startTransition(async () => {
      const result = target.kind === "support" ? await openSupportChatAction() : await openMasterChatAction({ masterId: target.masterId });
      if (!result.ok) return setError(result.error);
      router.push(`/dashboard/messages/${result.id}`);
    });
  }
  // return
  return (
    <div className="space-y-1">
      <button className="btn-primary" disabled={pending} onClick={open}>
        <MessageCircle className="size-4" /> {label}
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
