import { createHash, randomBytes } from "node:crypto";

// Токен запрошення показується власнику один раз, у базі зберігається лише його хеш.
export function createInviteToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, tokenHash: hashInviteToken(token) };
}

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
