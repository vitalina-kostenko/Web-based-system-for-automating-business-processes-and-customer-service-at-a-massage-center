// interface
export const ROLES = ["client", "staff", "admin", "support"] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  client: "Client",
  staff: "Master",
  admin: "Administrator",
  support: "Support",
};

export const ACCOUNT_TYPES = ["personal", "business"] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export function toRole(value: unknown): Role {
  return ROLES.includes(value as Role) ? (value as Role) : "client";
}
