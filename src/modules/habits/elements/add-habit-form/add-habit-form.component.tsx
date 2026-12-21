"use client";

import { useState, useTransition, type FC } from "react";
import { Plus } from "lucide-react";
import { HABIT_TEMPLATES } from "@/entities/habit/client";
import { addHabitAction } from "@/features/habits/api/habits.actions";
import { useT } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps { existing: string[] }

// component
const AddHabitFormComponent: FC<Readonly<IProps>> = (props) => {
  const { existing } = props;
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
    <Card as="section" className="space-y-3">
      <h2 className="font-semibold">{t("Add a habit")}</h2>
      <div className="flex flex-wrap gap-2">
        {HABIT_TEMPLATES
          .filter((h) => !existing.includes(h.key))
          .map((h) => (
            <button key={h.key} className="chip-link text-xs" disabled={pending} onClick={() => add({ template: h.key })}>
              <Plus className="mr-1 size-3" /> {t(h.title)}
              {h.days ? <span className="ml-1 text-muted">({h.days} {t("d.)")}</span> : null}
            </button>
          ))}
      </div>
      <div className="flex gap-2">
        <input className="input" placeholder={t("Your own habit, e.g. \"1-minute plank\"")} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn-primary shrink-0" disabled={pending || title.trim().length < 2} onClick={() => add({ title })}>
          {t("Add")}</button>
      </div>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </Card>
  );
};

export default AddHabitFormComponent;
