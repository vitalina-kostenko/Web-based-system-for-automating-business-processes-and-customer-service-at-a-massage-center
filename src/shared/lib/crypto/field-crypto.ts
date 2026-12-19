import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Шифрування окремих полів у базі (телефон, побажання до запису) алгоритмом AES-256-GCM.
// Ключ: 32 байти в hex у змінній DATA_ENCRYPTION_KEY (згенерувати: openssl rand -hex 32).
// Формат значення: enc:v1:<iv>:<tag>:<шифротекст>, усе в base64url.
// Старі незашифровані значення читаються як є і шифруються при наступному записі.

const PREFIX = "enc:v1:";
let warned = false;

function readKey(): Buffer | null {
  const hex = process.env.DATA_ENCRYPTION_KEY;
  if (!hex) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATA_ENCRYPTION_KEY is not set: refusing to store personal data unencrypted");
    }
    if (!warned) {
      warned = true;
      console.warn("[crypto] DATA_ENCRYPTION_KEY не задано: у режимі розробки поля зберігаються без шифрування");
    }
    return null;
  }
  const key = Buffer.from(hex, "hex");
  if (key.length !== 32) throw new Error("DATA_ENCRYPTION_KEY must be 32 bytes in hex (64 characters)");
  return key;
}

export function isEncrypted(value: string) {
  return value.startsWith(PREFIX);
}

export function encryptField(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return value === "" ? "" : null;
  if (isEncrypted(value)) return value;
  const key = readKey();
  if (!key) return value;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + [iv, tag, data].map((part) => part.toString("base64url")).join(":");
}

export function decryptField(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (!isEncrypted(value)) return value;
  const key = readKey();
  if (!key) throw new Error("DATA_ENCRYPTION_KEY is required to read encrypted data");
  const [iv, tag, data] = value.slice(PREFIX.length).split(":").map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
