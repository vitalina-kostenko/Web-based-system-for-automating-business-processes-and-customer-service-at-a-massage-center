"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { isDisabledDay, monthGrid, parseIso, shiftMonth, todayIso } from "@/shared/utils/calendar-grid.util";
import { opensToLeft } from "@/shared/utils/panel-side.util";
import { LOCALE_TAGS, useLocale, useT } from "@/shared/i18n";

// interface
type DatePickerProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

// component
export function DatePicker({ value, defaultValue, onValueChange, name, min, max, placeholder, disabled, className, "aria-label": ariaLabel }: DatePickerProps) {
  const t = useT();
  const locale = useLocale();
  const tag = LOCALE_TAGS[locale];
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const parsed = parseIso(current);
  const today = todayIso();
  const [open, setOpen] = useState(false);
  const [toLeft, setToLeft] = useState(false);

  const [view, setView] = useState(() => {
    const base = parseIso(current) ?? parseIso(today)!;

    return { year: base.year, monthIndex: base.monthIndex };
  });

  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const monthLabel = useMemo(
    () => new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(view.year, view.monthIndex, 1))),
    [tag, view],
  );

  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + index)))),
    [tag],
  );

  const display = parsed
    ? new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(parsed.year, parsed.monthIndex, parsed.day)))
    : "";

  useEffect(() => {
    if (!open) return;

    const onDown = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("mousedown", onDown);

    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function commit(next: string) {
    setInner(next);
    onValueChange?.(next);
    setOpen(false);
  }

  function toggle() {
    setToLeft(opensToLeft(root.current, 288));

    if (!open) {
      const base = parseIso(current) ?? parseIso(today)!;
      setView({ year: base.year, monthIndex: base.monthIndex });
    }

    setOpen((state) => !state);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") setOpen(false);
  }

  const step = (delta: number) => setView((state) => shiftMonth(state.year, state.monthIndex, delta));

  // return
  return (
    <div ref={root} className={cn("relative", className)} onKeyDown={onKeyDown}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel}
        onClick={toggle}
        className="input flex w-full items-center justify-between gap-2 text-left disabled:opacity-60"
      >
        <span className={cn("min-w-0 flex-1 truncate", !display && "text-muted")}>{display || placeholder || t("Pick a date")}</span>
        <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden />
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={monthLabel}
          className={cn("absolute top-full z-50 mt-2 w-72 rounded-2xl border border-border bg-surface p-3 text-sm text-fg shadow-[0_12px_32px_-12px_rgb(20_40_35/0.35)]", toLeft ? "right-0" : "left-0")}
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => step(-1)} aria-label={t("Previous month")} className="grid size-8 place-items-center rounded-lg transition hover:bg-soft">
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <span className="font-semibold capitalize">{monthLabel}</span>
            <button type="button" onClick={() => step(1)} aria-label={t("Next month")} className="grid size-8 place-items-center rounded-lg transition hover:bg-soft">
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-muted">
            {weekdays.map((weekday) => (
              <span key={weekday} className="py-1 capitalize">{weekday}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5">
            {monthGrid(view.year, view.monthIndex).map((cell) => {
              const off = isDisabledDay(cell.iso, min, max);
              const selected = cell.iso === current;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={off}
                  aria-pressed={selected}
                  onClick={() => commit(cell.iso)}
                  className={cn(
                    "mx-auto grid size-9 place-items-center rounded-full transition",
                    !cell.inMonth && "text-muted/50",
                    cell.iso === today && !selected && "font-semibold text-brand ring-1 ring-brand/40",
                    selected ? "bg-brand font-semibold text-white dark:text-bg" : !off && "hover:bg-soft",
                    off && "cursor-not-allowed opacity-30",
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
            <button type="button" onClick={() => commit("")} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-muted transition hover:bg-soft">
              <X className="size-3.5" aria-hidden /> {t("Clear")}
            </button>
            <button
              type="button"
              disabled={isDisabledDay(today, min, max)}
              onClick={() => commit(today)}
              className="rounded-lg px-2 py-1 font-medium text-brand transition hover:bg-soft disabled:opacity-40"
            >
              {t("Today")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
