"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/shared/i18n";

// interface
type CountUpProps = { to: number; suffix?: string; durationMs?: number };

// component
// Counts from 0 to `to` the first time it becomes visible.
export function CountUp({ to, suffix = "", durationMs = 1200 }: CountUpProps) {
  const t = useT();
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  // hook
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let frame = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame = requestAnimationFrame(() => setValue(to));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, durationMs]);
  // return
  return (
    <span ref={ref}>
      {value}
      {t(suffix)}
    </span>
  );
}
