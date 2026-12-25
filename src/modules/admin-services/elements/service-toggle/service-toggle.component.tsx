"use client";

import type { FC } from "react";
import { toggleServiceAction } from "@/features/manage-service/api/manage-service.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";

// interface
interface IProps { id: string; active: boolean }

// component
const ServiceToggleComponent: FC<Readonly<IProps>> = (props) => {
  const { id, active } = props;
  const t = useT();
  const { pending, run } = useActionToast();

  // return
  return (
    <button
      className="btn-outline h-8 px-3"
      disabled={pending}
      onClick={() => run(() => toggleServiceAction(id, !active), active ? "Service disabled" : "Service enabled")}
    >
      {active ? t("Disable") : t("Enable")}
    </button>
  );
};

export default ServiceToggleComponent;
