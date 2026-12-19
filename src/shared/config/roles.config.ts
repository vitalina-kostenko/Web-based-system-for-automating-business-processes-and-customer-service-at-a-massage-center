// interface
export const roles = ["client", "admin"] as const;

export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  client: "Клієнт",
  admin: "Адміністратор",
};

export function toRole(value: unknown): Role {
  return value === "admin" ? "admin" : "client";
}
