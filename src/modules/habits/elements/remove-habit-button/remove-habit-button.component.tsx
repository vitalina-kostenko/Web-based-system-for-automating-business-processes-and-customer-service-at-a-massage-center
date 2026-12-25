"use client";

import { useTransition, type FC } from "react";
import { Trash2 } from "lucide-react";
import { removeHabitAction } from "@/features/habits/api/habits.actions";
import { askConfirm } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { habitId: string }

// component
const RemoveHabitButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { habitId } = props;
  const t = useT();
  const [pending, startTransition] = useTransition();

  // return
  return (
    <button
      className="btn-ghost h-8 px-2 text-muted"
      disabled={pending}
      aria-label={t("Remove habit")}
      onClick={async () => {
        const agreed = await askConfirm({ title: "Remove this habit?", text: "The history of marks will be kept.", confirm: "Remove", danger: true });
        if (agreed) startTransition(async () => void (await removeHabitAction({ habitId })));
      }}
    >
      <Trash2 className="size-4" />
    </button>
  );
};

export default RemoveHabitButtonComponent;
