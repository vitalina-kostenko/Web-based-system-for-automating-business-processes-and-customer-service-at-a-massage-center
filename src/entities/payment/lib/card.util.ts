import { TEST_CARDS, type ITestCard } from "@/entities/payment/model/test-cards.constants";
import type { ActionResult } from "@/shared/interfaces";

// interface
export interface ICardInput { number: string; expiry: string; cvc: string }

// utils
export const onlyDigits = (value: string) => value.replace(/\D/g, "");

export function formatCardNumber(value: string) {
  return onlyDigits(value).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiry(value: string) {
  const digits = onlyDigits(value).slice(0, 4);

  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function passesLuhn(number: string) {
  const digits = onlyDigits(number);
  if (digits.length < 13) return false;

  const sum = [...digits].reverse().reduce((total, char, index) => {
    const digit = Number(char) * (index % 2 ? 2 : 1);

    return total + (digit > 9 ? digit - 9 : digit);
  }, 0);

  return sum % 10 === 0;
}

export function isExpiryValid(expiry: string, now = new Date()) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return false;

  return new Date(2000 + Number(match[2]), Number(match[1]), 1) > now;
}

export function maskCard(number: string) {
  return `•••• ${onlyDigits(number).slice(-4)}`;
}

export function checkTestCard(card: ICardInput, now = new Date()): ActionResult<{ card: ITestCard }> {
  const number = onlyDigits(card.number);
  if (!passesLuhn(number)) return { ok: false, error: "Check the card number" };
  const testCard = TEST_CARDS.find((item) => item.number === number);
  if (!testCard) return { ok: false, error: "Only the test cards below work here. Do not enter a real card." };
  if (!isExpiryValid(card.expiry, now)) return { ok: false, error: "Check the card expiry date" };
  if (!/^\d{3}$/.test(card.cvc)) return { ok: false, error: "The CVC must have 3 digits" };

  return { ok: true, card: testCard };
}
