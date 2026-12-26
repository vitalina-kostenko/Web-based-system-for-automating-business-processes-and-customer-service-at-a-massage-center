"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IQuestion { title: string; text?: string; confirm: string; cancel?: string; danger?: boolean }

interface IRequest extends IQuestion { resolve: (agreed: boolean) => void }

// store
let request: IRequest | null = null;
const listeners = new Set<() => void>();

function show(next: IRequest | null) {
  request = next;
  for (const listener of listeners) listener();
}

export function askConfirm(question: IQuestion) {
  request?.resolve(false);

  return new Promise<boolean>((resolve) => show({ ...question, resolve }));
}

function answer(agreed: boolean) {
  request?.resolve(agreed);
  show(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => void listeners.delete(listener);
}

// component
export function ConfirmDialog() {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const current = useSyncExternalStore(subscribe, () => request, () => null);

  useEffect(() => {
    if (current && !dialog.current?.open) dialog.current?.showModal();
  }, [current]);

  if (!current) return null;

  // return
  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      aria-describedby={current.text ? "confirm-text" : undefined}
      className="sheet m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-border bg-surface p-6 text-fg shadow-2xl"
      onCancel={(event) => {
        event.preventDefault();
        answer(false);
      }}
      onClick={(event) => event.target === event.currentTarget && answer(false)}
    >
      <h2 id="confirm-title" className="text-lg font-semibold">{t(current.title)}</h2>
      {current.text && <p id="confirm-text" className="mt-2 text-sm text-muted">{t(current.text)}</p>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-outline" autoFocus onClick={() => answer(false)}>{t(current.cancel ?? "Go back")}</button>
        <button type="button" className={cn("btn-primary", current.danger && "bg-danger hover:bg-danger/90 active:bg-danger/90")} onClick={() => answer(true)}>{t(current.confirm)}</button>
      </div>
    </dialog>
  );
}
