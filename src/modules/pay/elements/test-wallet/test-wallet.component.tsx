"use client";

import type { FC } from "react";
import { formatCardNumber, TEST_CARDS } from "@/entities/payment/client";
import { CARD_TONES } from "@/modules/pay/elements/test-wallet/test-wallet.constants";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { number: string; disabled: boolean; onPick: (number: string) => void }

// component
const TestWalletComponent: FC<Readonly<IProps>> = (props) => {
  const { number, disabled, onPick } = props;
  const t = useT();

  // return
  return (
    <div className="space-y-3">
      <p className="text-sm">
        <span className="font-semibold">{t("Take a test card.")}</span>{" "}
        <span className="text-muted">{t("No real money is charged, and a real card will not work here.")}</span>
      </p>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TEST_CARDS.map((card) => {
          const active = number === formatCardNumber(card.number);

          return (
            <li key={card.number}>
              <button type="button" disabled={disabled} aria-pressed={active} className="group w-full text-left disabled:opacity-50" onClick={() => onPick(card.number)}>
                <span
                  className={cn(
                    "flex h-16 items-end rounded-xl p-2.5 text-xs text-white tabular-nums transition-transform group-hover:-translate-y-1",
                    CARD_TONES[card.outcome],
                    active && "-translate-y-1 outline-3 outline-offset-2 outline-brand",
                  )}
                >
                  •• {card.number.slice(-4)}
                </span>

                <span className="mt-2 block text-xs leading-snug">{t(card.label)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default TestWalletComponent;
