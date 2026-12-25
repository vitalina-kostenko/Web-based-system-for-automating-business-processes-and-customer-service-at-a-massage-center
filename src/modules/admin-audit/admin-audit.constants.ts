// constant
export const AUDIT_COLUMNS = ["When", "Who", "Action", "Details"];

export const AUDIT_DAYS = 90;
export const AUDIT_LIMIT = 5000;
export const AUDIT_STEP = 100;

export const GROUPS: { value: string; label: string; prefixes: string[] }[] = [
  { value: "bookings", label: "Bookings", prefixes: ["appointment.", "auto_booking.", "visit."] },
  { value: "money", label: "Money", prefixes: ["payment.", "wallet.", "package.", "certificate.", "referral.", "payroll."] },
  { value: "shop", label: "Shop", prefixes: ["shop.", "order."] },
  { value: "team", label: "Team", prefixes: ["team.", "master.", "client."] },
  { value: "services", label: "Services and schedule", prefixes: ["service.", "schedule.", "promo."] },
  { value: "security", label: "Account security", prefixes: ["account.", "telegram.", "report."] },
];
