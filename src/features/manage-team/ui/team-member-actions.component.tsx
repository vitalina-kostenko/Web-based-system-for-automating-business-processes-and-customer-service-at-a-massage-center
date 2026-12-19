"use client";

import { useTransition } from "react";
import { removeStaffAction, revokeInviteAction } from "../api/manage-team.actions";

// interface
type TeamMemberActionsProps = { masterId: string; inviteId?: string; hasAccount: boolean };

// component
export function TeamMemberActions({ masterId, inviteId, hasAccount }: TeamMemberActionsProps) {
  const [pending, startTransition] = useTransition();
  if (hasAccount) {
    // return
    return (
      <button
        className="btn-danger h-8 px-3"
        disabled={pending}
        onClick={() => {
          if (confirm("Відключити акаунт від майстра? Людина стане звичайним клієнтом, записи залишаться.")) {
            startTransition(() => removeStaffAction({ id: masterId }));
          }
        }}
      >
        Відключити
      </button>
    );
  }
  if (!inviteId) return null;
  // return
  return (
    <button className="btn-ghost h-8 px-3" disabled={pending} onClick={() => startTransition(() => revokeInviteAction({ id: inviteId }))}>
      Відкликати
    </button>
  );
}
