import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const LINK_TOKEN_TTL_MS = 15 * 60_000;

export function newLinkToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Порівняння секрету вебхука за сталий час. */
export function secretsMatch(provided: string | null | undefined, expected: string | undefined) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
