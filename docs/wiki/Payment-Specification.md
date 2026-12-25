# Payment Specification

What the card payment module must do, how it is protected and how each rule is checked. How it is built: [Payments and Wallet](Payments-and-Wallet).

| | |
|---|---|
| Version | 1.3, 25 December 2026 |
| Status | test bank works; monobank is implemented and covered by tests with a simulated bank, but has not been run against the real bank API yet |
| Code | `src/entities/payment`, `src/features/checkout`, `src/modules/pay`, `app/api/payments` |

## 1. Scope

**In scope:** card payment for a wallet top-up, booking, package, support and shop order; the test bank; the monobank payment page; receipts; automatic checking of open payments.

**Out of scope:** storing cards, recurring charges, refunds to the card (refunds go to the wallet), currencies other than UAH, fiscal receipts (PRRO).

## 2. Participants

| Participant | Role |
|---|---|
| Client | creates and pays their own payments, sees the receipt |
| Calma server | creates payments, decides nothing on the client's word, settles |
| Bank | `test` (built in) or `monobank` (external), confirms the payment |
| Daily cron | finishes payments that were left open |
| Administrator | sees payment events in the activity log |

## 3. Functional requirements

| ID | Requirement |
|---|---|
| FR-1 | The amount and purpose are set by the server when the payment is created. The client sends only the payment id. |
| FR-2 | A payment has one of four states: `pending`, `paid`, `failed`, `cancelled`. |
| FR-3 | A successful payment is applied exactly once, whatever the number of clicks, webhooks or retries. |
| FR-4 | In test mode only four published test cards are accepted. Any other number is refused before it leaves the browser and again on the server. |
| FR-5 | After a decline the client can use another card in the same payment. The fifth failed attempt closes it. |
| FR-6 | The card that needs confirmation is charged only after the correct bank code. |
| FR-7 | With monobank the card is entered on the bank page. One payment has one invoice. |
| FR-8 | The result is always read from the bank API; the webhook only says that something changed. |
| FR-9 | A payment that was not started within 30 minutes is closed and reserved stock is released. A bank invoice lives for one hour. |
| FR-10 | Money confirmed after the payment was closed goes to the client's wallet. |
| FR-11 | The client gets a receipt with purpose, amount, last four card digits, time and payment number. |
| FR-12 | A failed or cancelled payment can be repeated as a new one while the booking, package or price is still valid. A shop order cannot be repeated because its stock has been released. |
| FR-13 | Every result is sent to the client in the dashboard, by email and in Telegram when they are connected. |

## 4. States

```mermaid
stateDiagram-v2
  [*] --> pending: created and sealed
  pending --> pending: decline, attempts left
  pending --> paid: bank confirmed, all checks passed
  pending --> failed: 5 declines or time expired
  pending --> cancelled: client cancelled
  failed --> paid: late confirmation, money to the wallet
  cancelled --> paid: late confirmation, money to the wallet
```

## 5. Checks before money is applied

```mermaid
flowchart TD
  A[Bank says: paid] --> B{Amount, currency and payment id match?}
  B -- no --> X[Nothing is applied, payment.mismatch in the log]
  B -- yes --> C{Payment is still pending?}
  C -- no --> D{Was it closed before?}
  D -- yes --> E[Money to the wallet, once]
  D -- no --> F[Already paid, do nothing]
  C -- yes --> G{Seal is valid?}
  G -- no --> Y[Rollback, payment.tampered in the log]
  G -- yes --> H[Apply the purpose in one transaction]
  H --> I[Notify the client after commit]
```

## 6. Data

Table `payments`:

| Column | Meaning |
|---|---|
| `id` | random UUID, also the reference sent to the bank |
| `user_id`, `purpose`, `ref_id` | who pays and for what |
| `amount` | whole hryvnias, the database refuses zero and negative values |
| `status`, `created_at`, `paid_at` | state and time |
| `provider`, `provider_ref`, `page_url` | bank, invoice id, payment page; the pair provider + invoice is unique |
| `card_mask` | last four digits only |
| `attempts`, `failure_reason` | failed attempts and the last reason |
| `seal` | HMAC-SHA-256 of id, client, purpose, reference, amount and provider |

Never stored and never logged by the application: the full card number, expiry date, CVC, bank code.

## 7. Interfaces

| Interface | Input | Result |
|---|---|---|
| `payWithTestCardAction` | payment id, number, expiry, CVC | `done`, `challenge` or an error |
| `confirmTestCardAction` | payment id, bank code | `done` or an error |
| `openInvoiceAction` | payment id | bank page address |
| `cancelPaymentAction` | payment id | closed payment |
| `retryPaymentAction` | payment id | address of the new payment |
| `POST /api/payments/monobank/webhook` | bank body and `X-Sign` | 200 accepted, 401 bad signature, 404 provider is off, 413 body over 64 KB, 500 bank unavailable (the bank repeats the call) |
| `GET /api/cron/daily` | `CRON_SECRET` | checks open payments |

Every action requires a session, checks that the payment belongs to the client and allows 20 calls per minute.

## 8. Security

| Threat | Protection |
|---|---|
| The client changes the amount or reports a fake success | amount and result exist only on the server (FR-1, FR-8) |
| A payment row is changed in the database | the seal is made with a key that is not in the database; a changed or unsealed payment is never applied |
| Someone else's payment is opened or paid | owner check in every action and on the page; the answer is the same as for a missing payment |
| Forged webhook | ECDSA signature check, then the status is read from the bank |
| Repeated or reordered webhooks | conditional update of the `pending` state inside a transaction |
| Another invoice is attached to a payment | reference, amount and currency are compared; the invoice id is unique in the database |
| Stolen card testing | 5 declines close a payment, 10 declines in a day pause card payments of the account for 24 hours, the client is alerted |
| Guessing the bank code | every try is counted before the code is compared, so parallel tries do not help; wrong codes count as declines |
| Redirect to a fake bank page | only `https` addresses of `mbnk.biz` and `monobank.ua` are accepted, checked when the invoice is created and again before the redirect |
| The bank takes the money back after payment | `payment.reversed` in the log and an alert to the administrators; the purchase is not cancelled automatically |
| Stock blocked by unpaid orders | at most 2 unpaid orders per client; expired ones return the stock on the next purchase |
| Many abandoned payments slow the daily check | it works in batches with a time limit, reminders still run |
| Activity log flooding | a repeated mismatch of one payment is logged once |
| The client takes the money back after the massage | the client can cancel or move a visit only before it starts; after that only the centre can |
| Prepayment skipped by leaving the card page | when the payment is closed, the unpaid booking of a client who must prepay is cancelled |
| Test cards used after release | test cards stop working when another provider is active; a wrong setting stops payments instead of enabling test mode |
| Real card typed in test mode | refused in the browser, browser autofill is off |
| Leak of the bank token | server-side variable, never sent to the browser or written to logs |
| Payment id leaks to other sites | `Referrer-Policy: same-origin` and no caching on payment pages |

Log events: `payment.settled`, `payment.declined`, `payment.paused`, `payment.mismatch`, `payment.tampered`, `payment.reversed`.

### Review of 25 December 2026

The module was reviewed by reading the code and attacking a running local build. Seven weak points were found, reproduced with tests and closed: `scripts/payment-attacks.db.test.ts`. The HTTP checks covered another client's payment, no session, another origin, a fake result and amount, wrong input types, a flood of requests, an unsigned and an oversized webhook, and card numbers in the database and the server log.

A second round on the same day covered the code around the payment and closed eight more: a cancellation or no-show recorded at the same moment as a payment lost or doubled the money, a late refund was shown as paid, parallel requests gave several free first visits and exceeded the booking limit, a repeated support purchase did not extend the period, and a cancelled package left its support active. Tests: `scripts/money-races.db.test.ts`, `scripts/payment-actions.db.test.ts`.

A third round covered bookings, auto-booking, the shop and the chat and closed ten more: a client could cancel or move a visit after it had started and get the money back, an unreliable client could skip the prepayment by opening and leaving the card page, auto-booking started twice booked and charged twice, a shop order or booking was left without a payment when card payment was not configured, a free product could not be ordered by card, promo codes could be guessed without a limit, a cancelled gift was lost, one unreadable message broke the chat. Tests: `scripts/visit-rules.db.test.ts`.

This is a self-review, not an independent penetration test.

### Known limits

- The seal protects payments, not the wallet ledger. Someone with write access to the database can change balances directly.
- A reversal is noticed through the webhook. Partial refunds made in the bank cabinet are not detected.
- Decline limits are per account, not per IP address or card.
- Two-factor sign-in is optional, so a stolen session can start a payment, although it cannot read card data.

## 9. Acceptance checks

| Check | Expected | Test |
|---|---|---|
| `4242 4242 4242 4242`, three parallel clicks | one top-up | `checkout.db.test.ts` |
| `4000 0027 6000 3184` and code `123456` | paid only after the code | `checkout.db.test.ts` |
| `4000 0000 0000 9995`, then `4242...` | decline, then paid | `checkout.db.test.ts` |
| Five declines | payment closed | `checkout.db.test.ts` |
| Ten declines in two payments | third payment refused, one alert | `checkout.db.test.ts` |
| Amount, client, purpose or seal changed in the database | not applied | `checkout.db.test.ts` |
| Bank reports a different amount, currency or reference | not applied | `checkout.db.test.ts` |
| Bank confirms after cancellation | money in the wallet once | `checkout.db.test.ts` |
| Changed body or foreign signature in the webhook | 401 | `checkout.test.ts` |
| Any other valid card number in test mode | refused | `checkout.test.ts` |

## 10. Before accepting real money

1. Make a payment, a decline and a cancellation with the free monobank test token on the deployed site.
2. Sign the acquiring contract and replace `MONOBANK_TOKEN` with the live token.
3. Decide on fiscal receipts (PRRO) and refunds to the card with the accountant and the bank: this version does not include them.
4. Start with a clean database or remove all wallet money, packages and orders bought with test cards. Otherwise test money pays for real visits.
5. Pay and refund a small amount with a real card.
6. Order an independent security test.
