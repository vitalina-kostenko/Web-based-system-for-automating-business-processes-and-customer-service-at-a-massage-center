"use client";

import { useTransition, type FC } from "react";
import { toggleServiceAction } from "@/features/manage-service/api/manage-service.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { id: string; active: boolean }

// component
const ServiceToggleComponent: FC<Readonly<IProps>> = (props) => {
  const { id, active } = props;
  const t = useT();
  const [pending, startTransition] = useTransition();

  // return
  return (
    <button
      className="btn-outline h-8 px-3"
      disabled={pending}
      onClick={() => startTransition(() => toggleServiceAction(id, !active))}
    >
      {active ? t("Disable") : t("Enable")}
    </button>
  );
};

export default ServiceToggleComponent;
