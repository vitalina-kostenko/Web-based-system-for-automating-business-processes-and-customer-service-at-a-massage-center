"use client";

import { useState, useTransition, type FC } from "react";
import { Check } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { toggleCheckinAction } from "@/features/habits/api/habits.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { habitId: string; done: boolean }

// component
const CheckinButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { habitId, done } = props;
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
            if (result.ok && result.reward) setReward(t("+{amount} ₴ for {days} days in a row!", { amount: result.reward.amount, days: result.reward.days }));
          })
        }
        className={cn(
          "flex size-11 items-center justify-center rounded-full border-2 transition",
          done ? "border-brand bg-brand text-white dark:text-bg" : "border-border hover:border-brand",
        )}
        title={done ? t("Remove mark") : t("Done today")}
      >
        <Check className="size-5" />
      </button>
      {reward && <span className="text-xs font-medium text-brand">{t(reward)}</span>}
    </div>
  );
};

export default CheckinButtonComponent;
