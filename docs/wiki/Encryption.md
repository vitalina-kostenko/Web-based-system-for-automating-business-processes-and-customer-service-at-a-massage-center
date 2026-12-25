# Encryption

Calma encrypts personal data at the application level, before it reaches the database. A leaked database dump, a backup or a read-only database role shows only ciphertext for these fields.

## What is encrypted

| Field | Table | Purpose label |
|---|---|---|
| Phone number | `user.phone` | `user.phone` |
| Booking notes (wishes, health notes) | `appointments.notes` | `appointment.notes` |
| Chat messages | `messages.body` | `message.body` |
| Master notes after a visit | `visit_notes.work`, `attention`, `advice` | `visit.note` |
| Gift certificate code | `gift_certificates.code` (search goes by the SHA-256 hash) | `certificate.code` |
| Gift certificate name and wish | `gift_certificates.recipient`, `message` | `certificate.text` |

Other secrets are protected by the libraries that own them: passwords are hashed with scrypt (Better Auth), the 2FA secret is encrypted by the `twoFactor` plugin, staff invite tokens are stored as SHA-256 hashes, and database backups are encrypted with AES-256 (see [Backups](Backups)).

## How a value is encrypted

```mermaid
flowchart LR
  pt["Plain text<br/>+380 67 123 45 67"] --> pad["Pad to 32-byte blocks<br/>0x80 then zeros"]
  mk[("DATA_ENCRYPTION_KEY<br/>master key, 256 bit")] --> hkdf["HKDF-SHA256<br/>info = calma:field:user.phone"]
  hkdf --> sk["Field subkey<br/>256 bit, cached per process"]
  iv["Random 96-bit nonce"] --> gcm
  pad --> gcm["AES-256-GCM"]
  sk --> gcm
  aad["AAD<br/>calma|v2|kid|user.phone"] --> gcm
  gcm --> ct["ciphertext + 128-bit tag"]
  ct --> out["enc:v2:kid:nonce:tag:ciphertext"]
```

## How a value is read

```mermaid
flowchart TD
  v([Stored value]) --> p{Prefix}
  p -- none --> plain[Plain text left from before encryption:<br/>returned as is, marked for re-encryption]
  p -- enc:v1 --> v1[Try every configured master key<br/>directly, AES-256-GCM without AAD]
  p -- enc:v2 --> kid{Key id in the keyring?}
  kid -- no --> err1[Error: key not configured]
  kid -- yes --> d[Derive the field subkey,<br/>rebuild the AAD for the expected field]
  d --> tag{GCM tag valid?}
  tag -- no --> err2[Error: tampered, wrong field or wrong key]
  tag -- yes --> unpad[Remove padding] --> ok([Plain text])
  v1 --> ok
```

The caller always says which field it expects (`decryptField(value, "user.phone")`). If somebody copies a chat message ciphertext into the phone column, the AAD differs and the tag check fails.

## Scheme (format v2)

| Layer | Choice | Why |
|---|---|---|
| Cipher | AES-256-GCM | authenticated encryption: any change to the ciphertext is detected |
| Nonce | 96-bit random per value | the same phone encrypted twice gives two different ciphertexts |
| Key derivation | HKDF-SHA256 from the master key, one 256-bit subkey per field (`info = calma:field:<purpose>`) | a key for one field cannot decrypt another field |
| Associated data (AAD) | `calma|v2|<key id>|<purpose>` | binds the ciphertext to its field, format version and key; moving a phone ciphertext into a chat message or editing the header fails authentication |
| Padding | ISO/IEC 7816-4 to a multiple of 32 bytes | ciphertext length does not reveal the exact length of a phone number or note |
| Key id | first 8 hex chars of SHA-256 of the master key | lets several keys live side by side during rotation, without revealing the key |
| Key check | 64 hex characters, at least 8 distinct bytes | rejects empty, short or obviously weak keys at startup |

Stored value:

```
enc:v2:<key id>:<nonce>:<auth tag>:<ciphertext>      (base64url parts)
```

Code: `src/shared/services/crypto/field-crypto.util.ts`. Every call names its field:

```ts
encryptField(phone, "user.phone");
decryptField(row.notes, "appointment.notes");
```

## Compatibility with the first format

Values written before this change use `enc:v1:` (AES-256-GCM with the raw master key, no HKDF and no AAD). They are still read with any configured key and are marked for re-encryption. Plain text left from before encryption was enabled is read as is and is also marked.

## Keys and rotation

| Variable | Meaning |
|---|---|
| `DATA_ENCRYPTION_KEY` | master key, 32 random bytes in hex: `openssl rand -hex 32` |
| `DATA_ENCRYPTION_KEYS` | optional, comma-separated; the first key is the active one (used to encrypt), others are kept for reading |

`DATA_ENCRYPTION_KEY` is always added to the keyring for reading. In production the app refuses to start writing personal data when no key is set. In development without a key, fields are stored as plain text and a warning is printed once.

Rotation without downtime:

```mermaid
sequenceDiagram
  autonumber
  actor O as Owner
  participant V as Vercel
  participant App as Calma
  participant DB as Postgres
  O->>V: DATA_ENCRYPTION_KEYS = new key (old key stays in DATA_ENCRYPTION_KEY)
  O->>V: Redeploy
  App->>DB: new values written with the new key id
  App->>DB: old values still read with the old key
  O->>App: npm run db:reencrypt (dry run, counts rows)
  O->>App: reencrypt --apply
  App->>DB: UPDATE ... WHERE id = ? AND value = old (row by row)
  O->>App: dry run again: 0 rows left
  O->>V: DATA_ENCRYPTION_KEY = new key, remove DATA_ENCRYPTION_KEYS, Redeploy
```

Steps:

1. Generate a new key: `openssl rand -hex 32`. Save it in a password manager.
2. In Vercel set `DATA_ENCRYPTION_KEYS=<new key>` and keep the old `DATA_ENCRYPTION_KEY`. Redeploy. New data is now written with the new key, old data still reads.
3. Re-encrypt existing rows:
   ```bash
   npm run db:reencrypt            # dry run: counts rows that need it
   npx tsx --env-file=.env.local scripts/reencrypt.script.ts --apply
   ```
   The script only updates a row if it has not changed since it was read, so it is safe while the site is running. It never deletes data.
4. When the dry run reports 0 everywhere, set `DATA_ENCRYPTION_KEY=<new key>`, remove `DATA_ENCRYPTION_KEYS` and redeploy.

The same script moves `v1` values and leftover plain text to `v2`.

> Losing every key means losing the encrypted fields. Keep a copy of each key outside Vercel.

## Tests

`scripts/crypto.test.ts` checks: round trip and random nonces, rejected tampering, field binding (a phone ciphertext does not decrypt as a note), header tampering with another key id, length hiding by padding, wrong key, weak key, rotation and re-encryption, and reading the `v1` format. `scripts/chat.db.test.ts` and `scripts/security.db.test.ts` check that the database holds only ciphertext and that the data export returns decrypted values.

## Known limits

- Encrypted fields cannot be searched or sorted in SQL. None of the screens needs that today.
- The key lives in the hosting environment variables. A full compromise of the running server exposes the key; a separate key management service (KMS) would be the next step.
