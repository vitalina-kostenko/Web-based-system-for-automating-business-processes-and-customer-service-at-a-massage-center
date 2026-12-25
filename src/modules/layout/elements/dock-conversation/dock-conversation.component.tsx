"use client";

import { useEffect, useState, type FC } from "react";
import { useRouter } from "next/navigation";
import { ChatThreadComponent, type IChatMessage } from "@/features/chat/ui/chat-thread";
import { useT } from "@/shared/i18n";

// interface
interface IProps { conversationId: string; meId: string }

interface IThread { messages: IChatMessage[]; lockedReason: string | null }

// component
const DockConversationComponent: FC<Readonly<IProps>> = (props) => {
  const { conversationId, meId } = props;
  const t = useT();
  const router = useRouter();
  const [thread, setThread] = useState<IThread | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/chat/${conversationId}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) return setFailed(true);
        setThread((await response.json()) as IThread);
        router.refresh();
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void load();

    return () => controller.abort();
  }, [conversationId, router]);

  if (failed) {
    // return
    return <p className="p-6 text-center text-sm text-muted">{t("The conversation could not be opened. Try again.")}</p>;
  }

  if (!thread) {
    // return
    return <p className="p-6 text-center text-sm text-muted">{t("Loading…")}</p>;
  }

  // return
  return <ChatThreadComponent conversationId={conversationId} meId={meId} initial={thread.messages} lockedReason={thread.lockedReason ?? undefined} compact />;
};

export default DockConversationComponent;
