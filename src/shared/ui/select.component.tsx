"use client";

import { Children, isValidElement, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { opensToLeft } from "@/shared/utils/panel-side.util";
import { cn } from "@/shared/utils/cn.util";

// interface
type OptionElement = ReactElement<{ value?: string | number; children?: ReactNode }>;

type SelectProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  children: ReactNode;
};

// component
export function Select({ value, defaultValue, onValueChange, name, disabled, className, "aria-label": ariaLabel, children }: SelectProps) {
  const options = Children.toArray(children)
    .filter((child): child is OptionElement => isValidElement(child))
    .map((child) => ({ value: String(child.props.value ?? ""), label: child.props.children }));

  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? inner;
  const selected = options.find((option) => option.value === current) ?? options[0];
  const [open, setOpen] = useState(false);
  const [toLeft, setToLeft] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;

    const onDown = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("mousedown", onDown);

    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function pick(next: string) {
    setOpen(false);
    if (next === current) return;
    setInner(next);
    onValueChange?.(next);
  }

  function openList() {
    setToLeft(opensToLeft(root.current, 260));
    setActive(Math.max(0, options.findIndex((option) => option.value === current)));
    setOpen(true);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") return setOpen(false);

    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openList();
      }

      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = options[active];
      if (option) pick(option.value);
    }
  }

  // return
  return (
    <div ref={root} className={cn("relative", className)} onKeyDown={onKeyDown}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : openList())}
        className="input flex w-full items-center justify-between gap-2 text-left disabled:opacity-60"
      >
        <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className={cn("absolute top-full z-50 mt-2 max-h-64 min-w-full w-max max-w-xs overflow-auto rounded-2xl border border-border bg-surface p-1 text-sm text-fg shadow-[0_12px_32px_-12px_rgb(20_40_35/0.35)]", toLeft ? "right-0" : "left-0")}
        >
          {options.map((option, index) => (
            <li key={option.value} role="option" aria-selected={option.value === current}>
              <button
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(option.value)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition",
                  index === active && "bg-soft",
                  option.value === current && "font-semibold text-brand",
                )}
              >
                <span>{option.label}</span>
                {option.value === current && <Check className="size-4 shrink-0" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
