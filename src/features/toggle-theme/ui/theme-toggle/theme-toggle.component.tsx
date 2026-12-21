"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useT } from "@/shared/i18n";

// component
const ThemeToggleComponent = () => {
  const t = useT();
  const { resolvedTheme, setTheme } = useTheme();

  // return
  return (
    <button
      type="button"
      aria-label={t("Change theme")}
      className="btn-ghost size-10 px-0"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="size-5 dark:hidden" />
      <Moon className="hidden size-5 dark:block" />
    </button>
  );
};

export default ThemeToggleComponent;
