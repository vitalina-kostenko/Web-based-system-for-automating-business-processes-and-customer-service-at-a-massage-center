// interface
export type PaymentProvider = "test" | "monobank";

// utils
export function normalizeProvider(value: string | undefined | null): PaymentProvider | null {
  const name = value?.trim().toLowerCase() || "test";
  if (name === "test" || name === "mock") return "test";

  return name === "monobank" ? name : null;
}
