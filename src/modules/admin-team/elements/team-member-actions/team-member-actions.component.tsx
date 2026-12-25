"use client";

import type { FC } from "react";
import { removeStaffAction, revokeInviteAction } from "@/features/manage-team/api/manage-team.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";

// interface
interface IProps { masterId: string; inviteId?: string; hasAccount: boolean }

// component
const TeamMemberActionsComponent: FC<Readonly<IProps>> = (props) => {
  const { masterId, inviteId, hasAccount } = props;
  const t = useT();
  const { pending, run } = useActionToast();

  if (hasAccount) {
    // return
    return (
      <button
        className="btn-danger h-8 px-3"
        disabled={pending}
        onClick={() => {
          if (confirm(t("Disconnect the account from the master? The person becomes a regular client, bookings stay."))) {
            run(() => removeStaffAction({ id: masterId }), "The account is disconnected");
          }
        }}
      >
        {t("Disconnect")}</button>
    );
  }

  if (!inviteId) return null;

  // return
  return (
    <button className="btn-ghost h-8 px-3" disabled={pending} onClick={() => run(() => revokeInviteAction({ id: inviteId }), "The invitation is revoked")}>
      {t("Revoke")}</button>
  );
};

export default TeamMemberActionsComponent;
