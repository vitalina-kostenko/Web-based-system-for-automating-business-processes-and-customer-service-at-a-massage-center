import { test } from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";

import {
  decryptField,
  encryptField,
  isEncrypted,
  needsReencryption,
  reencryptField,
} from "../src/shared/services/crypto/field-crypto.util";

const KEY_A = "7f3a9c1e5b2d8f4a6c0e9b1d3f5a7c2e4b6d8f0a1c3e5b7d9f2a4c6e8b0d1f3a";
const KEY_B = "c4e1a7f3092b5d8e6a1c3f5b7d9e0a2c4e6b8d1f3a5c7e9b0d2f4a6c8e1b3d5f";

function setKeys(primary: string, keyring?: string) {
  process.env.DATA_ENCRYPTION_KEY = primary;
  if (keyring) process.env.DATA_ENCRYPTION_KEYS = keyring;
  else delete process.env.DATA_ENCRYPTION_KEYS;
}

setKeys(KEY_A);

test("шифрування: туди й назад, щоразу новий шифротекст, формат v2 з id ключа", () => {
  const a = encryptField("+380 67 123 45 67", "user.phone")!;
  const b = encryptField("+380 67 123 45 67", "user.phone")!;
  assert.ok(isEncrypted(a));
  assert.match(a, /^enc:v2:[0-9a-f]{8}:/);
  assert.notEqual(a, b);
  assert.ok(!a.includes("380"));
  assert.equal(decryptField(a, "user.phone"), "+380 67 123 45 67");
});

test("шифрування: старі відкриті значення читаються, порожні не шифруються", () => {
  assert.equal(decryptField("болить шия", "appointment.notes"), "болить шия");
  assert.equal(encryptField("", "appointment.notes"), "");
  assert.equal(encryptField(undefined, "appointment.notes"), null);
});

test("шифрування: підмінений шифротекст відхиляється (GCM)", () => {
  const value = encryptField("секрет", "message.body")!;
  const broken = value.slice(0, -2) + (value.endsWith("A") ? "BB" : "AA");
  assert.throws(() => decryptField(broken, "message.body"));
});

test("шифрування: шифротекст прив'язаний до поля, підстановка в інше поле не читається", () => {
  const phone = encryptField("+380671234567", "user.phone")!;
  assert.throws(() => decryptField(phone, "appointment.notes"));
  assert.throws(() => decryptField(phone, "message.body"));
});

test("шифрування: підмінений id ключа в заголовку відхиляється", () => {
  const value = encryptField("секрет", "message.body")!;
  setKeys(KEY_B);
  const kidB = encryptField("x", "message.body")!.split(":")[2];
  setKeys(KEY_A, KEY_B);
  const parts = value.split(":");
  parts[2] = kidB;
  assert.throws(() => decryptField(parts.join(":"), "message.body"));
  setKeys(KEY_A);
  assert.throws(() => decryptField(parts.join(":"), "message.body"), /not configured/);
});

test("шифрування: довжина приховується доповненням до 32 байтів", () => {
  const short = encryptField("1", "message.body")!;
  const longer = encryptField("12345678901234567890", "message.body")!;
  assert.equal(short.length, longer.length);
});

test("шифрування: інший ключ не розшифровує", () => {
  const value = encryptField("секрет", "message.body")!;
  setKeys(KEY_B);
  assert.throws(() => decryptField(value, "message.body"));
  setKeys(KEY_A);
});

test("шифрування: слабкий ключ відхиляється", () => {
  setKeys("a".repeat(64));
  assert.throws(() => encryptField("x", "user.phone"), /too weak/);
  setKeys(KEY_A);
});

test("ротація ключів: старі дані читаються, перешифрування переводить на активний ключ", () => {
  const old = encryptField("болить шия", "appointment.notes")!;
  setKeys(KEY_A, KEY_B);
  assert.equal(decryptField(old, "appointment.notes"), "болить шия");
  assert.equal(needsReencryption(old), true);
  const fresh = reencryptField(old, "appointment.notes")!;
  assert.notEqual(fresh.split(":")[2], old.split(":")[2]);
  assert.equal(needsReencryption(fresh), false);
  setKeys(KEY_B);
  assert.equal(decryptField(fresh, "appointment.notes"), "болить шия");
  setKeys(KEY_A);
});

test("сумісність: формат v1 (без HKDF і AAD) читається і позначається для перешифрування", () => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(KEY_A, "hex"), iv);
  const data = Buffer.concat([cipher.update("+380501112233", "utf8"), cipher.final()]);
  const v1 = "enc:v1:" + [iv, cipher.getAuthTag(), data].map((part) => part.toString("base64url")).join(":");
  assert.equal(decryptField(v1, "user.phone"), "+380501112233");
  assert.equal(needsReencryption(v1), true);
  assert.equal(needsReencryption("відкритий текст"), true);
  assert.equal(decryptField(reencryptField(v1, "user.phone"), "user.phone"), "+380501112233");
});
