import { createHash } from "node:crypto";
import { randomCode } from "@/shared/utils/short-code.util";

// constant
const PREFIX = "CALMA";
const LENGTH = 12;

export function formatGiftCode(raw: string) {
  return [PREFIX, raw.slice(0, 4), raw.slice(4, 8), raw.slice(8, 12)].join("-");
}

export const createGiftCode = () => formatGiftCode(randomCode(LENGTH));

export function normalizeGiftCode(input: string): string | null {
  const letters = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const raw = letters.length === PREFIX.length + LENGTH && letters.startsWith(PREFIX) ? letters.slice(PREFIX.length) : letters;

  return raw.length === LENGTH ? formatGiftCode(raw) : null;
}

export const hashGiftCode = (code: string) => createHash("sha256").update(code).digest("hex");
