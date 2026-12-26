"use client";

import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { Bell } from "lucide-react";
import { useT } from "@/shared/i18n";

// interface
interface IProps { unread: number; children: ReactNode }

// component
const BellMenuComponent: FC<Readonly<IProps>> = (props) => {
  const { unread, children } = props;
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // return
  return (
    <div ref={root} className="sm:relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={unread > 0 ? t("Notifications, unread: {n}", { n: unread }) : t("Notifications")}
        className="btn-ghost relative size-10 px-0"
        onClick={() => setOpen((state) => !state)}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <section aria-label={t("Notifications")} className="absolute inset-x-4 top-full z-20 mt-2 space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-lg sm:inset-x-auto sm:right-0 sm:w-80">
          {children}
        </section>
      )}
    </div>
  );
};

export default BellMenuComponent;
