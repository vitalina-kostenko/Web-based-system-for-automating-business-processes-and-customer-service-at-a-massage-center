import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

export type FieldPurpose = "user.phone" | "appointment.notes" | "message.body" | "certificate.code" | "certificate.text" | "visit.note";

// interface
interface IMasterKey { kid: string; key: Buffer }

// constant
const V1 = "enc:v1:";
const V2 = "enc:v2:";
const HKDF_SALT = Buffer.from("calma-field-encryption-v2");
const BLOCK = 32;
let warned = false;
const subkeys = new Map<string, Buffer>();

// utils
function parseKey(hex: string): Buffer {
  const trimmed = hex.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(trimmed)) throw new Error("Encryption keys must be 32 bytes in hex (64 characters)");
  const key = Buffer.from(trimmed, "hex");
  if (new Set(key).size < 8) throw new Error("Encryption key is too weak: generate it with `openssl rand -hex 32`");

  return key;
}

function keyId(key: Buffer) {
  return createHash("sha256").update(key).digest("hex").slice(0, 8);
}

function readKeyring(): IMasterKey[] {
  const list = (process.env.DATA_ENCRYPTION_KEYS ?? "").split(",").filter((part) => part.trim());
  if (process.env.DATA_ENCRYPTION_KEY) list.push(process.env.DATA_ENCRYPTION_KEY);
  const ring: IMasterKey[] = [];

  for (const hex of list) {
    const key = parseKey(hex);
    const kid = keyId(key);
    if (!ring.some((entry) => entry.kid === kid)) ring.push({ kid, key });
  }

  if (!ring.length) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATA_ENCRYPTION_KEY is not set: refusing to store personal data unencrypted");
    }

    if (!warned) {
      warned = true;
      console.warn("[crypto] DATA_ENCRYPTION_KEY is not set: in development mode fields are stored unencrypted");
    }
  }

  return ring;
}

function subkey(master: IMasterKey, purpose: FieldPurpose | "payment.seal") {
  const cacheKey = `${master.kid}:${purpose}`;
  let derived = subkeys.get(cacheKey);

  if (!derived) {
    derived = Buffer.from(hkdfSync("sha256", master.key, HKDF_SALT, `calma:field:${purpose}`, 32));
    subkeys.set(cacheKey, derived);
  }

  return derived;
}

function aad(kid: string, purpose: FieldPurpose) {
  return Buffer.from(`calma|v2|${kid}|${purpose}`);
}

function pad(data: Buffer) {
  const size = Math.ceil((data.length + 1) / BLOCK) * BLOCK;
  const out = Buffer.alloc(size);
  data.copy(out);
  out[data.length] = 0x80;

  return out;
}

function unpad(data: Buffer) {
  let end = data.length - 1;
  while (end >= 0 && data[end] === 0) end--;
  if (end < 0 || data[end] !== 0x80) throw new Error("Invalid padding");

  return data.subarray(0, end);
}

function b64(part: Buffer) {
  return part.toString("base64url");
}

export function isEncrypted(value: string) {
  return value.startsWith(V2) || value.startsWith(V1);
}

export function encryptField(value: string | null | undefined, purpose: FieldPurpose): string | null {
  if (value === null || value === undefined || value === "") return value === "" ? "" : null;
  if (isEncrypted(value)) return value;
  const [active] = readKeyring();
  if (!active) return value;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", subkey(active, purpose), iv);
  cipher.setAAD(aad(active.kid, purpose));
  const data = Buffer.concat([cipher.update(pad(Buffer.from(value, "utf8"))), cipher.final()]);

  return `${V2}${active.kid}:${b64(iv)}:${b64(cipher.getAuthTag())}:${b64(data)}`;
}

function decryptV2(value: string, purpose: FieldPurpose, ring: IMasterKey[]) {
  const [kid, ...parts] = value.slice(V2.length).split(":");
  const master = ring.find((entry) => entry.kid === kid);
  if (!master) throw new Error(`Encryption key ${kid} is not configured`);
  const [iv, tag, data] = parts.map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", subkey(master, purpose), iv);
  decipher.setAAD(aad(kid, purpose));
  decipher.setAuthTag(tag);

  return unpad(Buffer.concat([decipher.update(data), decipher.final()])).toString("utf8");
}

function decryptV1(value: string, ring: IMasterKey[]) {
  const [iv, tag, data] = value.slice(V1.length).split(":").map((part) => Buffer.from(part, "base64url"));

  for (const master of ring) {
    try {
      const decipher = createDecipheriv("aes-256-gcm", master.key, iv);
      decipher.setAuthTag(tag);

      return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
    } catch {
      continue;
    }
  }

  throw new Error("No configured key can read this value");
}

export function decryptField(value: string | null | undefined, purpose: FieldPurpose): string | null {
  if (value === null || value === undefined) return null;
  if (!isEncrypted(value)) return value;
  const ring = readKeyring();
  if (!ring.length) throw new Error("DATA_ENCRYPTION_KEY is required to read encrypted data");

  return value.startsWith(V2) ? decryptV2(value, purpose, ring) : decryptV1(value, ring);
}

export function needsReencryption(value: string | null | undefined) {
  if (!value) return false;
  if (!value.startsWith(V2)) return true;
  const [active] = readKeyring();

  return Boolean(active) && value.slice(V2.length).split(":")[0] !== active.kid;
}

export function reencryptField(value: string | null | undefined, purpose: FieldPurpose) {
  if (!needsReencryption(value)) return value ?? null;

  return encryptField(decryptField(value, purpose), purpose);
}

function sealWith(master: IMasterKey, content: string) {
  return createHmac("sha256", subkey(master, "payment.seal")).update(content).digest();
}

export function createSeal(content: string): string | null {
  const [active] = readKeyring();

  return active ? `${active.kid}:${b64(sealWith(active, content))}` : null;
}

export function isSealValid(content: string, seal: string | null): boolean {
  const ring = readKeyring();
  if (!ring.length) return true;
  const [kid, mark] = (seal ?? "").split(":");
  const master = ring.find((entry) => entry.kid === kid);
  if (!master || !mark) return false;
  const expected = sealWith(master, content);
  const actual = Buffer.from(mark, "base64url");

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
