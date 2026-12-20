"use client";

import { useTransition } from "react";
import { togglePromoAction } from "../api/manage-promo.actions";
import { useT } from "@/shared/i18n";

// interface
type PromoToggleProps = { id: string; active: boolean };

// component
export function PromoToggle({ id, active }: PromoToggleProps) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  // return
  return (
    <button
      className="btn-outline h-8 px-3"
      disabled={pending}
      onClick={() => startTransition(() => togglePromoAction(id, !active))}
    >
      {active ? t("Вимкнути") : t("Увімкнути")}
    </button>
  );
}
