import Link from "next/link";
import { BellRing, CalendarClock, Sparkles } from "lucide-react";
import type { IReminder } from "@/entities/appointment";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { items: IReminder[] }

const TONES = {
  accent: { box: "border-brand/30 bg-brand/10", icon: Sparkles, iconClass: "text-brand" },
  info: { box: "border-border bg-surface", icon: CalendarClock, iconClass: "text-brand" },
  warn: { box: "border-warn/30 bg-warn/10", icon: BellRing, iconClass: "text-warn" },
};

// component
async function RemindersComponent({ items }: IProps) {
  const t = await getT();
  if (!items.length) return null;
  // return
  return (
    <section aria-label={t("Нагадування")} className="space-y-3">
      {items.map((item) => {
        const tone = TONES[item.tone];
        const Icon = tone.icon;
        const external = item.href?.startsWith("/api/");
        return (
          <div key={item.id} className={cn("flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center", tone.box)}>
            <Icon className={cn("size-5 shrink-0", tone.iconClass)} />
            <div className="flex-1">
              <p className="font-medium">{t(item.title)}</p>
              <p className="text-sm text-muted">{t(item.body)}</p>
            </div>
            {item.href &&
              (external ? (
                <a href={item.href} className="btn-outline">
                  {t(item.action)}
                </a>
              ) : (
                <Link href={item.href} className={item.tone === "info" ? "btn-outline" : "btn-primary"}>
                  {t(item.action)}
                </Link>
              ))}
          </div>
        );
      })}
    </section>
  );
}

export default RemindersComponent;
