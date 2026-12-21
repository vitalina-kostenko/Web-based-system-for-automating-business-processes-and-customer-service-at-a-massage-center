"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { openMasterChatAction, openSupportChatAction } from "@/features/chat/api/chat.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { target: { kind: "support" } | { kind: "master"; masterId: string }; label?: string }

// component
const OpenChatButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { target, label = "Message" } = props;
  const t = useT();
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
        <MessageCircle className="size-4" /> {t(label)}
      </button>
      {error && <p className="text-xs text-danger">{t(error)}</p>}
    </div>
  );
};

export default OpenChatButtonComponent;
