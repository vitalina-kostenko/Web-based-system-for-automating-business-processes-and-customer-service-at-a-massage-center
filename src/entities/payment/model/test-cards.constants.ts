// interface
export type TestCardOutcome = "approve" | "decline" | "no_funds" | "challenge";

export interface ITestCard { number: string; outcome: TestCardOutcome; label: string }

// constant
export const TEST_CARDS: ITestCard[] = [
  { number: "4242424242424242", outcome: "approve", label: "Payment succeeds" },
  { number: "4000002760003184", outcome: "challenge", label: "Asks for a bank code" },
  { number: "4000000000009995", outcome: "no_funds", label: "Not enough funds" },
  { number: "4000000000000002", outcome: "decline", label: "Bank declines" },
];

export const TEST_BANK_CODE = "123456";

export const MAX_CARD_ATTEMPTS = 5;
