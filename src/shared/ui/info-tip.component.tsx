"use client";

import { useRef, useState } from "react";
import { Info } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
type InfoTipProps = { text: string; className?: string };

// constant
const HALF_WIDTH = 120;
const EDGE = 12;

// component
export function InfoTip({ text, className }: InfoTipProps) {
  const t = useT();
  const root = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);

  function keepOnScreen() {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    const centre = box.left + box.width / 2;
    const screen = document.documentElement.clientWidth;
    setShift(Math.max(EDGE + HALF_WIDTH - centre, 0) + Math.min(screen - EDGE - HALF_WIDTH - centre, 0));
  }

  // return
  return (
    <span ref={root} className={cn("group/tip relative inline-flex", className)} onPointerEnter={keepOnScreen} onFocus={keepOnScreen}>
      <button type="button" aria-label={t(text)} className="rounded-full text-muted outline-none transition hover:text-brand focus-visible:text-brand focus-visible:ring-2 focus-visible:ring-brand/40">
        <Info className="size-4" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute hidden left-1/2 top-full z-30 mt-2 w-60 -translate-x-1/2 rounded-2xl border border-border bg-surface p-3 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-fg shadow-[0_12px_32px_-12px_rgb(60_40_20/0.35)] group-focus-within/tip:block group-hover/tip:block"
        style={{ marginLeft: shift }}
      >
        {t(text)}
      </span>
    </span>
  );
}
