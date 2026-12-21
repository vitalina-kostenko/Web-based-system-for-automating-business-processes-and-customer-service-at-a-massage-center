"use client";

import { useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
type ToastItem = { id: number; ok: boolean; text: string };

// store
let items: ToastItem[] = [];
let counter = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function dismiss(id: number) {
  items = items.filter((item) => item.id !== id);
  emit();
}

function push(ok: boolean, text: string) {
  const id = ++counter;
  items = [...items.slice(-3), { id, ok, text }];
  emit();
  setTimeout(() => dismiss(id), ok ? 3500 : 6000);
}

export const toast = {
  success: (text: string) => push(true, text),
  error: (text: string) => push(false, text),
};

const empty: ToastItem[] = [];

// component
export function Toaster() {
  const t = useT();

  const list = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    () => items,
    () => empty,
  );

  // return
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6">
      {list.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-surface p-3.5 text-sm shadow-[0_12px_32px_-12px_rgb(60_40_20/0.35)] animate-[toast-in_0.25s_ease-out]",
            item.ok ? "border-brand/40" : "border-danger/40",
          )}
        >
          {item.ok ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-brand" /> : <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" />}
          <p className="flex-1 font-medium">{t(item.text)}</p>
          <button aria-label={t("Close")} className="rounded-full p-0.5 text-muted hover:bg-soft" onClick={() => dismiss(item.id)}>
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
