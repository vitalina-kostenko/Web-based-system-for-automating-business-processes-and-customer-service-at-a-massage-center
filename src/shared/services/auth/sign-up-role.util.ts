import type { AccountType, Role } from "@/shared/constants/roles.constants";
import type { ActionResult } from "@/shared/interfaces";

// interface
export interface ISignUpContext {
  accountType: AccountType;
  hasOwner: boolean;
  invite: { email: string; expiresAt: Date; acceptedAt: Date | null; role?: "staff" | "support" } | null;
  email: string;
  now: Date;
}

export type SignUpDecision = ActionResult<{ role: Role }>;

export function decideSignUpRole({ accountType, hasOwner, invite, email, now }: ISignUpContext): SignUpDecision {
  if (invite) {
    if (invite.acceptedAt) return { ok: false, error: "The invitation has already been used" };
    if (invite.expiresAt <= now) return { ok: false, error: "The invitation has expired. Ask the owner to send a new one" };
    if (invite.email !== email) return { ok: false, error: "The invitation was sent to a different email" };

    return { ok: true, role: invite.role ?? "staff" };
  }

  if (accountType === "business") {
    if (hasOwner) {
      return { ok: false, error: "The centre already has an owner. Ask them to add you to the team through an invitation" };
    }

    return { ok: true, role: "admin" };
  }

  return { ok: true, role: "client" };
}
