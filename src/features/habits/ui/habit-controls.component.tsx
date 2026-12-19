"use client";

import { useState, useTransition } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { habitTemplates } from "@/entities/habit/client";
import { cn } from "@/shared/utils/cn.util";
import { addHabitAction, removeHabitAction, toggleCheckinAction } from "../api/habits.actions";
import { useT } from "@/shared/i18n";

export function CheckinButton({ habitId, done }: { habitId: string; done: boolean }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [reward, setReward] = useState("");
  // return
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        aria-pressed={done}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await toggleCheckinAction({ habitId });
            if (result.ok && result.reward) setReward(t("+{amount} ₴ за {days} днів поспіль!", { amount: result.reward.amount, days: result.reward.days }));
          })
        }
        className={cn(
          "flex size-11 items-center justify-center rounded-full border-2 transition",
          done ? "border-brand bg-brand text-white dark:text-bg" : "border-border hover:border-brand",
        )}
        title={done ? t("Зняти відмітку") : t("Зроблено сьогодні")}
      >
        <Check className="size-5" />
      </button>
      {reward && <span className="text-xs font-medium text-brand">{t(reward)}</span>}
    </div>
  );
}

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

export function AddHabitForm({ existing }: { existing: string[] }) {
  const t = useT();
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const add = (input: { template: string } | { title: string }) =>
    startTransition(async () => {
      setError("");
      const result = await addHabitAction(input);
      if (!result.ok) return setError(result.error);
      setTitle("");
    });
  // return
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">{t("Додати звичку")}</h2>
      <div className="flex flex-wrap gap-2">
        {habitTemplates
          .filter((h) => !existing.includes(h.key))
          .map((h) => (
            <button key={h.key} className="chip-link text-xs" disabled={pending} onClick={() => add({ template: h.key })}>
              <Plus className="mr-1 size-3" /> {t(h.title)}
              {h.days ? <span className="ml-1 text-muted">({h.days} {t("дн.)")}</span> : null}
            </button>
          ))}
      </div>
      <div className="flex gap-2">
        <input className="input" placeholder={t("Своя звичка, напр. «Планка 1 хвилина»")} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn-primary shrink-0" disabled={pending || title.trim().length < 2} onClick={() => add({ title })}>
          {t("Додати")}</button>
      </div>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </section>
  );
}
