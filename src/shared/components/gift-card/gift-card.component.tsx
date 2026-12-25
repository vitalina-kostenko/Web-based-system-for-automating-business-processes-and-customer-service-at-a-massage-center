"use client";

import type { FC } from "react";
import { CARD_COLORS } from "@/shared/components/gift-card/gift-card.constants";
import type { GiftDesign } from "@/shared/constants/gift.constants";
import { useT } from "@/shared/i18n";
import { formatPrice } from "@/shared/utils/format.util";

// interface
interface IProps { design: GiftDesign; amount: number; recipient: string; message: string; code: string }

// utils
const ART: Record<GiftDesign, React.ReactNode> = {
  stones: (
    <>
      <ellipse cx="120" cy="176" rx="78" ry="26" fillOpacity="0.95" />
      <ellipse cx="114" cy="126" rx="56" ry="21" fillOpacity="0.75" />
      <ellipse cx="124" cy="84" rx="37" ry="17" fillOpacity="0.55" />
      <ellipse cx="117" cy="51" rx="20" ry="12" fillOpacity="0.4" />
    </>
  ),
  waves: (
    <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
      <circle cx="136" cy="62" r="26" fill="#fff" stroke="none" />
      <path d="M14 122c22-20 42-20 64 0s42 20 64 0 42-20 64 0" />
      <path d="M14 154c22-20 42-20 64 0s42 20 64 0 42-20 64 0" strokeOpacity="0.7" />
      <path d="M14 186c22-20 42-20 64 0s42 20 64 0 42-20 64 0" strokeOpacity="0.45" />
    </g>
  ),
  leaves: (
    <>
      <path d="M112 208C108 150 112 96 130 34" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M130 34c22 14 26 38 8 60-18-16-22-38-8-60z" />
      <path d="M118 92c-32-10-52 2-60 28 28 8 50-2 60-28z" fillOpacity="0.8" />
      <path d="M114 124c30-14 52-6 66 18-26 14-50 8-66-18z" fillOpacity="0.65" />
      <path d="M111 158c-28-10-48 0-56 24 26 8 46 0 56-24z" fillOpacity="0.5" />
    </>
  ),
};

// component
const GiftCardComponent: FC<Readonly<IProps>> = (props) => {
  const { design, amount, recipient, message, code } = props;
  const t = useT();

  // return
  return (
    <article className="print-card relative flex min-h-72 flex-col justify-between overflow-hidden rounded-3xl p-6 text-white sm:p-7" style={{ backgroundColor: CARD_COLORS[design] }}>
      <svg viewBox="0 0 220 220" aria-hidden className="absolute -right-3 top-3 w-40 sm:w-48" fill="#fff">
        {ART[design]}
      </svg>
      <div className="relative space-y-1">
        <p className="text-sm">{t("Gift certificate")}</p>
        <p className="font-display text-4xl font-semibold tabular-nums sm:text-5xl">{formatPrice(amount)}</p>
      </div>
      <div className="relative max-w-[62%] space-y-1 py-4 text-sm">
        {recipient && <p className="[overflow-wrap:anywhere] text-base font-semibold">{recipient}</p>}
        {message && <p className="[overflow-wrap:anywhere]">{message}</p>}
      </div>
      <div className="relative flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <p className="font-mono text-base font-semibold tracking-wide sm:text-lg">{code}</p>
        <p className="font-display text-xl font-semibold">Calma</p>
      </div>
    </article>
  );
};

export default GiftCardComponent;
