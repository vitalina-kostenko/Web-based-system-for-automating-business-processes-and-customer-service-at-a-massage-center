import { createHash, randomBytes } from "node:crypto";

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
