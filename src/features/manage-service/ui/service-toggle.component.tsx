"use client";

import { useTransition } from "react";
import { toggleServiceAction } from "@/features/manage-service/api/manage-service.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { id: string; active: boolean }

// component
function ServiceToggleComponent({ id, active }: IProps) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  // return
  return (
    <button
      className="btn-outline h-8 px-3"
      disabled={pending}
      onClick={() => startTransition(() => toggleServiceAction(id, !active))}
    >
      {active ? t("Вимкнути") : t("Увімкнути")}
    </button>
  );
}

export default ServiceToggleComponent;
