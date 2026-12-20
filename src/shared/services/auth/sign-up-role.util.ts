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
    if (invite.acceptedAt) return { ok: false, error: "Запрошення вже використано" };
    if (invite.expiresAt <= now) return { ok: false, error: "Термін дії запрошення минув. Попросіть власника надіслати нове" };
    if (invite.email !== email) return { ok: false, error: "Запрошення надіслано на іншу пошту" };
    return { ok: true, role: invite.role ?? "staff" };
  }
  if (accountType === "business") {
    if (hasOwner) {
      return { ok: false, error: "Центр уже має власника. Попросіть його додати вас у команду через запрошення" };
    }
    return { ok: true, role: "admin" };
  }
  return { ok: true, role: "client" };
}
