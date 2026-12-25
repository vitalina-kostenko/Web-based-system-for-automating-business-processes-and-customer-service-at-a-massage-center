import type { FC } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, MessageCircleQuestion } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import type { TFunction } from "@/shared/i18n";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card } from "@/shared/ui";
import { HELP_LINKS, TIPS } from "@/modules/dashboard/elements/support-inbox/support-inbox.constants";

// interface
export interface IInboxItem { id: string; clientName: string; unread: number; preview: string; at: Date | null }

function ago(date: Date | null, t: TFunction, tag: string) {
  if (!date) return "";
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return t("just now");
  if (minutes < 60) return t("{n} min ago", { n: minutes });
  if (minutes < 1440) return t("{n} h ago", { n: Math.round(minutes / 60) });

  return date.toLocaleDateString(tag, { day: "numeric", month: "short" });
}

// interface
interface IProps { items: IInboxItem[] }

// component
const SupportInboxComponent: FC<Readonly<IProps>> = async (props) => {
  const { items } = props;
  const t = await getT();
  const locale = await getLocale();

  // return
  return (
    <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-[1.6fr_1fr]">
      <Card as="section" className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">{t("Request queue")}</h2>
          <Link href="/dashboard/messages" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
            {t("All")}{" "}<ArrowRight className="size-4" />
          </Link>
        </div>
        {items.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl bg-soft px-4 py-10 text-center">
            <CircleCheck className="size-8 text-brand" />
            <p className="font-medium">{t("All requests have been handled")}</p>
            <p className="max-w-xs text-sm text-muted">{t("New client messages will appear here automatically: the page refreshes itself.")}</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={`/dashboard/messages/${item.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-3 transition hover:bg-soft">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft font-semibold text-brand">{item.clientName.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className={cn("truncate text-sm", item.unread > 0 ? "font-semibold" : "font-medium")}>{t(item.clientName)}</span>
                      <span className="shrink-0 text-xs text-muted">{ago(item.at, t, LOCALE_TAGS[locale])}</span>
                    </span>
                    <span className="block truncate text-sm text-muted">{t(item.preview || "No messages")}</span>
                  </span>
                  {item.unread > 0 && <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">{item.unread}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex flex-col gap-4">
        <Card as="section" className="p-5">
          <h2 className="font-display text-lg font-semibold">{t("At hand")}</h2>
          <ul className="mt-3 flex flex-col gap-1">
            {HELP_LINKS.map(({ href, label, hint, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-soft">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-soft text-brand">
                    <Icon className="size-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{t(label)}</span>
                    <span className="block text-xs text-muted">{t(hint)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card as="section" className="bg-soft p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <MessageCircleQuestion className="size-5 text-brand" /> {t("How to reply")}</h2>
          <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm text-muted">
            {TIPS.map((tip) => (
              <li key={tip}>{t(tip)}</li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default SupportInboxComponent;
