"use client";

import { useTransition } from "react";
import { markAllReadAction } from "@/features/read-notifications/api/read-notifications.actions";
import { useT } from "@/shared/i18n";

// component
function MarkReadButtonComponent() {
  const t = useT();
  const [pending, startTransition] = useTransition();
  // return
  return (
    <button
      className="text-xs font-medium text-brand disabled:opacity-50"
      disabled={pending}
      onClick={() => startTransition(() => markAllReadAction())}
    >
      {t("Позначити прочитаними")}</button>
  );
}

export default MarkReadButtonComponent;
