// constant
export const CLIENTS_STEP = 50;
export const LONG_ABSENCE_DAYS = 60;

export const VISIT_STATES = [
  { value: "upcoming", label: "Has a booking" },
  { value: "none", label: "No upcoming booking" },
  { value: "away", label: "Not seen for over 60 days" },
];

export const CLIENT_ORDERS = [
  { value: "spent", label: "Paid the most first" },
  { value: "recent", label: "Recent visit first" },
  { value: "name", label: "By name" },
];
