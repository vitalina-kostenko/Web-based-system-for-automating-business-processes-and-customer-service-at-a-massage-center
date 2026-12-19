import { Info } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type InfoTipProps = { text: string; className?: string };

// component
// Pure-CSS popover: opens on hover and on keyboard focus, so it works without JS and is reachable by Tab.
export async function InfoTip({ text, className }: InfoTipProps) {
  const t = await getT();
  // return
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      <button type="button" aria-label={t(text)} className="rounded-full text-muted outline-none transition hover:text-brand focus-visible:text-brand focus-visible:ring-2 focus-visible:ring-brand/40">
        <Info className="size-4" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 w-60 -translate-x-1/2 rounded-2xl border border-border bg-surface p-3 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-fg opacity-0 shadow-[0_12px_32px_-12px_rgb(60_40_20/0.35)] transition group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
      >
        {t(text)}
      </span>
    </span>
  );
}
