"use client";

import { useTransition } from "react";
import { removeStaffAction, revokeInviteAction } from "@/features/manage-team/api/manage-team.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { masterId: string; inviteId?: string; hasAccount: boolean }

// component
function TeamMemberActionsComponent({ masterId, inviteId, hasAccount }: IProps) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  if (hasAccount) {
    // return
    return (
      <button
        className="btn-danger h-8 px-3"
        disabled={pending}
        onClick={() => {
          if (confirm(t("Відключити акаунт від майстра? Людина стане звичайним клієнтом, записи залишаться."))) {
            startTransition(() => removeStaffAction({ id: masterId }));
          }
        }}
      >
        {t("Відключити")}</button>
    );
  }
  if (!inviteId) return null;
  // return
  return (
    <button className="btn-ghost h-8 px-3" disabled={pending} onClick={() => startTransition(() => revokeInviteAction({ id: inviteId }))}>
      {t("Відкликати")}</button>
  );
}

export default TeamMemberActionsComponent;
