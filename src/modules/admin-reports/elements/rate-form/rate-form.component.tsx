"use client";

import { useState, useTransition, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { saveRateAction } from "@/features/manage-payroll/api/payroll.actions";
import { toast } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { masterId: string; month: string; percent: number | null }

// component
const RateFormComponent: FC<Readonly<IProps>> = (props) => {
  const { masterId, month, percent } = props;
  const t = useT();
  const router = useRouter();
  const [value, setValue] = useState(percent === null ? "" : String(percent));
  const [pending, startTransition] = useTransition();
  const next = Number(value);
  const changed = value !== "" && next !== percent;
  const valid = Number.isInteger(next) && next >= 0 && next <= 100;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!changed || !valid) return;

    startTransition(async () => {
      const result = await saveRateAction({ masterId, month, percent: next });
      if (!result.ok) return toast.error(t(result.error));
      toast.success(t("Percentage saved"));
      router.refresh();
    });
  }

  // return
  return (
    <form className="flex items-center gap-2" onSubmit={submit}>
      <input className="input h-9 w-20" type="number" min={0} max={100} step={1} placeholder="40" aria-label={t("Share, %")} value={value} onChange={(event) => setValue(event.target.value)} />
      {changed && (
        <button type="submit" className="btn-primary size-9 px-0" disabled={pending || !valid} aria-label={t("Save")}>
          <Check className="size-4" />
        </button>
      )}
    </form>
  );
};

export default RateFormComponent;
