"use client";

import { useState, useTransition, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { HandCoins } from "lucide-react";
import { returnBalanceAction } from "@/features/return-balance/api/return-balance.actions";
import { PAYOUT_METHODS } from "@/modules/admin-clients/elements/return-balance/return-balance.constants";
import { Field, Select, toast } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { userId: string; balance: number; bonus: number }

type Method = (typeof PAYOUT_METHODS)[number]["value"];

// component
const ReturnBalanceComponent: FC<Readonly<IProps>> = (props) => {
  const { userId, balance, bonus } = props;
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(balance - bonus));
  const [method, setMethod] = useState<Method>("cash");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const paid = Number(amount);
  const valid = amount !== "" && Number.isInteger(paid) && paid >= 0 && paid <= balance;

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);

    startTransition(async () => {
      const result = await returnBalanceAction({ userId, expected: balance, paid, method });
      if (!result.ok) return setError(result.error);
      toast.success(t("The wallet balance is closed"));
      router.refresh();
    });
  }

  // return
  if (!open) {
    return (
      <button type="button" className="btn-outline px-4 text-sm" onClick={() => setOpen(true)}>
        <HandCoins className="size-4" /> {t("Return the remainder")}
      </button>
    );
  }

  return (
    <form className="w-full space-y-4 rounded-2xl bg-soft p-4 text-sm" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t("Handed to the client, ₴")}
          placeholder={t("For example, {amount}", { amount: balance })}
          type="number"
          min={0}
          max={balance}
          step={1}
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <div className="space-y-1.5">
          <span className="font-medium">{t("How the money was handed over")}</span>
          <Select value={method} disabled={paid === 0} aria-label={t("How the money was handed over")} onValueChange={(value) => setMethod(value as Method)}>
            {PAYOUT_METHODS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.label)}</option>
            ))}
          </Select>
        </div>
      </div>
      {bonus > 0 && <p className="text-muted">{t("Up to {bonus} ₴ of this balance are bonuses from the centre, so they are not included in the amount. You can change it.", { bonus })}</p>}
      {valid && (
        <p className="font-medium">
          {t("Returned: {paid} ₴, written off: {rest} ₴. The wallet will have 0 ₴. This cannot be undone.", { paid, rest: balance - paid })}
        </p>
      )}
      {error && <p className="text-danger" role="alert">{t(error)}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary px-4" disabled={pending || !valid}>{pending ? t("Saving...") : t("Close the balance")}</button>
        <button type="button" className="btn-outline px-4" disabled={pending} onClick={() => setOpen(false)}>{t("Cancel")}</button>
      </div>
    </form>
  );
};

export default ReturnBalanceComponent;
