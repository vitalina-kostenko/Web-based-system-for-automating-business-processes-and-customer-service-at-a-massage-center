"use client";

import { useEffect, useState, type FC, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/shared/i18n";
import { formatPrice } from "@/shared/utils/format.util";

// interface
interface IProps { price: number; title: string; action: string; summary: RefObject<HTMLElement | null>; onAction: () => void }

// component
const BookingBarComponent: FC<Readonly<IProps>> = (props) => {
  const { price, title, action, summary, onAction } = props;
  const t = useT();
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (!summary.current) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { rootMargin: "0px 0px -50% 0px" });
    observer.observe(summary.current);

    return () => observer.disconnect();
  }, [summary]);

  if (hidden) return null;

  // return
  return createPortal(
    <div className="fixed inset-x-0 bottom-[3.9rem] z-10 border-t border-border bg-surface px-4 py-2.5 md:bottom-0 md:left-[248px] lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-lg font-semibold leading-tight">{formatPrice(price)}</span>
          <span className="block truncate text-xs text-muted">{t(title)}</span>
        </span>
        <button type="button" className="btn-primary shrink-0" onClick={onAction}>{t(action)}</button>
      </div>
    </div>,
    document.body,
  );
};

export default BookingBarComponent;
