"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FC } from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { setLocale } from "@/shared/i18n/set-locale.action";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/shared/i18n/locales.constants";
import { isPublicPath, localizePath, splitLocale } from "@/shared/i18n/locale-path.util";
import { useLocale, useT } from "@/shared/i18n/i18n.hook";

// interface
interface IProps { className?: string; tone?: "default" | "light" }

// component
const LanguageSwitcherComponent: FC<Readonly<IProps>> = (props) => {
  const { className, tone = "default" } = props;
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
      const { path } = splitLocale(window.location.pathname);

      if (isPublicPath(path)) window.location.assign(localizePath(`${path}${window.location.search}`, next));
      else router.refresh();
    });
  }

  // return
  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("Interface language")}: ${LOCALE_NAMES[locale].full}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex size-10 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold outline-none transition active:scale-95 focus-visible:ring-2 focus-visible:ring-brand/40 max-sm:border-transparent sm:h-9 sm:w-auto sm:px-3",
          tone === "light" ? "border-white/30 bg-white/10 text-white hover:bg-white/20" : "border-border text-fg hover:bg-soft sm:bg-surface",
          open && tone === "default" && "bg-soft sm:bg-soft",
          pending && "opacity-60",
        )}
      >
        <Languages className="size-4 shrink-0" aria-hidden />
        <span className="hidden sm:inline">{t(LOCALE_NAMES[locale].short)}</span>
        <ChevronDown className={cn("hidden size-3.5 shrink-0 transition-transform sm:block", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t("Interface language")}
          className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-border bg-surface p-1 text-sm text-fg shadow-[0_12px_32px_-12px_rgb(20_40_35/0.35)]"
        >
          {LOCALES.map((code) => (
            <li key={code} role="option" aria-selected={code === locale}>
              <button
                type="button"
                lang={code}
                onClick={() => choose(code)}
                className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-soft", code === locale && "font-semibold text-brand")}
              >
                {LOCALE_NAMES[code].full}
                {code === locale && <Check className="size-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageSwitcherComponent;
