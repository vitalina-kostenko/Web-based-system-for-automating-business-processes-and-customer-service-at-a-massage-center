// constant
export const PRODUCT_FIELDS: { key: "price" | "stock" | "partnerUrl"; label: string; numeric?: boolean; placeholder?: string }[] = [
  { key: "price", label: "Price, ₴", numeric: true },
  { key: "stock", label: "In stock", numeric: true },
  { key: "partnerUrl", label: "Link to the partner's website (https://)", placeholder: "https://…" },
];

// constant
export const PRODUCT_FLAGS: { key: "active" | "usedInSessions" | "giftable"; label: string }[] = [
  { key: "active", label: "On sale" },
  { key: "usedInSessions", label: "Used in sessions" },
  { key: "giftable", label: "Can be chosen as a gift" },
];
