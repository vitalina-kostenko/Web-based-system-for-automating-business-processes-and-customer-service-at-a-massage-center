"use client";

import type { FC, FormEvent } from "react";
import { onlyDigits, TEST_BANK_CODE } from "@/entities/payment/client";
import { useT } from "@/shared/i18n";

// interface
interface IProps { formId: string; code: string; onChange: (code: string) => void; onSubmit: (event: FormEvent) => void }

// component
const BankCodeComponent: FC<Readonly<IProps>> = (props) => {
  const { formId, code, onChange, onSubmit } = props;
  const t = useT();

  // return
  return (
    <form id={formId} className="space-y-5" autoComplete="off" noValidate onSubmit={onSubmit}>
      <p className="w-fit max-w-sm rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-[#1f2a28]">
        {t("Your bank: the code for this payment is {code}. Do not tell it to anyone.", { code: TEST_BANK_CODE })}
      </p>

      <label className="block space-y-2">
        <span className="block text-sm text-white/80">{t("Bank code")}</span>

        <input
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          placeholder={TEST_BANK_CODE}
          value={code}
          onChange={(event) => onChange(onlyDigits(event.target.value).slice(0, 6))}
          className="card-input max-w-60 text-3xl tracking-[0.3em]"
        />
      </label>
    </form>
  );
};

export default BankCodeComponent;
