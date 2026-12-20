"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { removeHabitAction } from "../api/habits.actions";
import { useT } from "@/shared/i18n";

export function RemoveHabitButton({ habitId }: { habitId: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  // return
  return (
    <button
      className="btn-ghost h-8 px-2 text-muted"
      disabled={pending}
      aria-label={t("Прибрати звичку")}
      onClick={() => {
        if (window.confirm(t("Прибрати цю звичку? Історія відміток збережеться."))) startTransition(async () => void (await removeHabitAction({ habitId })));
      }}
    >
      <Trash2 className="size-4" />
    </button>
  );
}
