// interface
export const roles = ["client", "staff", "admin", "support"] as const;

export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  client: "Клієнт",
  staff: "Майстер",
  admin: "Адміністратор",
  support: "Підтримка",
};

export const accountTypes = ["personal", "business"] as const;

export type AccountType = (typeof accountTypes)[number];

export function toRole(value: unknown): Role {
  return roles.includes(value as Role) ? (value as Role) : "client";
}
