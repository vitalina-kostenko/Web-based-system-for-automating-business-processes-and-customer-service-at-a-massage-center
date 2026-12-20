"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";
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

  function choose(next: Locale) {
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  // return
  return (
    <div
      role="group"
      aria-label={t("Мова інтерфейсу")}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border p-0.5 text-xs font-semibold transition-opacity",
        tone === "light" ? "border-white/30 bg-white/10 text-white" : "border-border bg-surface text-muted",
        pending && "opacity-60",
        className,
      )}
    >
      <Languages className="ml-1.5 size-3.5 shrink-0" aria-hidden />
      {locales.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={t(localeNames[code].full)}
          aria-pressed={code === locale}
          onClick={() => choose(code)}
          className={cn(
            "rounded-full px-2 py-1 transition-colors",
            code === locale
              ? tone === "light"
                ? "bg-white text-[#1d4a3e]"
                : "bg-brand text-white"
              : tone === "light"
                ? "text-white/80 hover:bg-white/15"
                : "hover:bg-soft hover:text-fg",
          )}
        >
          {t(localeNames[code].short)}
        </button>
      ))}
    </div>
  );
}
