import type { AccountType, Role } from "@/shared/config/roles.config";

// interface
export type SignUpContext = {
  accountType: AccountType;
  hasOwner: boolean;
  invite: { email: string; expiresAt: Date; acceptedAt: Date | null; role?: "staff" | "support" } | null;
  email: string;
  now: Date;
};

export type SignUpDecision = { ok: true; role: Role } | { ok: false; error: string };

// Яку роль отримує новий акаунт. Права ніколи не беруться з форми напряму:
// працівник (майстер чи підтримка) — лише за чинним запрошенням на свою пошту, власник — лише якщо центр ще без власника.
export function decideSignUpRole({ accountType, hasOwner, invite, email, now }: SignUpContext): SignUpDecision {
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
