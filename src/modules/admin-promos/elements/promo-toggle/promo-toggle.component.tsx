"use client";

import type { FC } from "react";
import { togglePromoAction } from "@/features/manage-promo/api/manage-promo.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";

// interface
interface IProps { id: string; active: boolean }

// component
const PromoToggleComponent: FC<Readonly<IProps>> = (props) => {
  const { id, active } = props;
  const t = useT();
  const { pending, run } = useActionToast();

  // return
  return (
    <button
      className="btn-outline h-8 px-3"
      disabled={pending}
      onClick={() => run(() => togglePromoAction(id, !active), active ? "Promo code disabled" : "Promo code enabled")}
    >
      {active ? t("Disable") : t("Enable")}
    </button>
  );
};

export default PromoToggleComponent;
