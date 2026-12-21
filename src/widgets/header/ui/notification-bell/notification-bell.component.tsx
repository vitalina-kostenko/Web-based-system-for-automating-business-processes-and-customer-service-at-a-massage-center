import type { FC } from "react";
import { Bell } from "lucide-react";
import { getNotifications } from "@/entities/notification";
import { MarkReadButtonComponent } from "@/features/read-notifications/ui/mark-read-button";
import { cn } from "@/shared/utils/cn.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { userId: string }

// component
const NotificationBellComponent: FC<Readonly<IProps>> = async (props) => {
  const { userId } = props;
  const t = await getT();
  const locale = await getLocale();
  const { items, unread } = await getNotifications(userId);

  // return
  return (
    <details className="group relative">
      <summary className="btn-ghost relative size-10 cursor-pointer list-none px-0 [&::-webkit-details-marker]:hidden">
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-semibold text-white">
            {unread}
          </span>
        )}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <p className="font-semibold">{t("Notifications")}</p>
          {unread > 0 && <MarkReadButtonComponent />}
        </div>
        {items.length === 0 && <p className="text-sm text-muted">{t("Nothing here yet")}</p>}
        <ul className="max-h-80 space-y-2 overflow-y-auto">
          {items.map((item) => (
            <li key={item.id} className={cn("rounded-xl p-3 text-sm", item.read ? "" : "bg-soft")}>
              <p className="font-medium">{t(item.title)}</p>
              {item.body && <p className="text-muted">{t(item.body)}</p>}
              <p className="mt-1 text-xs text-muted">
                {item.createdAt.toLocaleString(LOCALE_TAGS[locale], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
};

export default NotificationBellComponent;
