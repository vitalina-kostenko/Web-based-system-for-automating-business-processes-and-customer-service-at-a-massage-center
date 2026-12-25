"use client";

import type { FC } from "react";
import { Headset } from "lucide-react";
import type { IDockConversation } from "@/modules/layout/elements/chat-dock/chat-dock.types";
import { useT } from "@/shared/i18n";
import { CountBadge } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";
import { initials } from "@/shared/utils/format.util";

// interface
interface IProps { conversations: IDockConversation[]; onOpen: (id: string) => void }

// component
const DockListComponent: FC<Readonly<IProps>> = (props) => {
  const { conversations, onOpen } = props;
  const t = useT();

  // return
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto p-2">
      {conversations.map((item) => (
        <li key={item.id}>
          <button type="button" className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-soft" onClick={() => onOpen(item.id)}>
            {item.photo ? (
              <img src={item.photo} alt="" className="size-11 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-soft text-sm font-semibold text-brand">
                {item.support ? <Headset className="size-5" /> : initials(item.title)}
              </span>
            )}

            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className={cn("truncate text-sm", item.unread > 0 ? "font-semibold" : "font-medium")}>{t(item.title)}</span>
                <span className="shrink-0 text-xs text-muted">{item.time}</span>
              </span>

              <span className="mt-0.5 flex items-center justify-between gap-2">
                <span className={cn("truncate text-sm", item.unread > 0 ? "text-fg" : "text-muted")}>
                  {item.mine && `${t("You")}: `}
                  {item.preview}
                </span>

                {item.unread > 0 && <CountBadge count={item.unread} className="shrink-0" />}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
};

export default DockListComponent;
