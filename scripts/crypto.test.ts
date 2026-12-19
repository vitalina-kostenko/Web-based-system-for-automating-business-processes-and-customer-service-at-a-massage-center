import { test } from "node:test";
import assert from "node:assert/strict";

import { decryptField, encryptField, isEncrypted } from "../src/shared/lib/crypto/field-crypto";

// Ключ читається під час кожного виклику, тож його можна задати тут.
process.env.DATA_ENCRYPTION_KEY = "a".repeat(64);

test("шифрування: туди й назад, щоразу новий шифротекст", () => {
  const a = encryptField("+380 67 123 45 67")!;
  const b = encryptField("+380 67 123 45 67")!;
  assert.ok(isEncrypted(a));
  assert.notEqual(a, b);
  assert.ok(!a.includes("380"));
  assert.equal(decryptField(a), "+380 67 123 45 67");
});

test("шифрування: старі відкриті значення читаються, порожні не шифруються", () => {
  assert.equal(decryptField("болить шия"), "болить шия");
  assert.equal(encryptField(""), "");
  assert.equal(encryptField(undefined), null);
});

test("шифрування: підмінений шифротекст відхиляється (GCM)", () => {
  const value = encryptField("секрет")!;
  const broken = value.slice(0, -2) + (value.endsWith("A") ? "BB" : "AA");
  assert.throws(() => decryptField(broken));
});

test("шифрування: інший ключ не розшифровує", () => {
  const value = encryptField("секрет")!;
  process.env.DATA_ENCRYPTION_KEY = "b".repeat(64);
  assert.throws(() => decryptField(value));
  process.env.DATA_ENCRYPTION_KEY = "a".repeat(64);
});
