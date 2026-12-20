"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { setLocale } from "./set-locale.action";
import { localeNames, locales, type Locale } from "./locales.constants";
import { useLocale, useT } from "./i18n.context";

// component
export function LanguageSwitcher({ className, tone = "default" }: { className?: string; tone?: "default" | "light" }) {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  // return
  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("Мова інтерфейсу")}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-brand/40",
          tone === "light" ? "border-white/30 bg-white/10 text-white hover:bg-white/20" : "border-border bg-surface text-fg hover:bg-soft",
          pending && "opacity-60",
        )}
      >
        <Languages className="size-4 shrink-0" aria-hidden />
        {t(localeNames[locale].short)}
        <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t("Мова інтерфейсу")}
          className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-border bg-surface p-1 text-sm text-fg shadow-[0_12px_32px_-12px_rgb(20_40_35/0.35)]"
        >
          {locales.map((code) => (
            <li key={code} role="option" aria-selected={code === locale}>
              <button
                type="button"
                lang={code}
                onClick={() => choose(code)}
                className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-soft", code === locale && "font-semibold text-brand")}
              >
                {localeNames[code].full}
                {code === locale && <Check className="size-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
