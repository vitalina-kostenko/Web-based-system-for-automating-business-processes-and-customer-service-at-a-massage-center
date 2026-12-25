# Payments and Wallet

Money in Calma follows two simple ideas: **the wallet is a ledger** (balance is never stored, only computed) and **a payment settles exactly once** (a conditional update decides who wins).

Code: `src/entities/wallet`, `src/entities/payment`, `src/features/checkout`, `src/features/purchase`.

## The wallet is a ledger

```mermaid
flowchart LR
  subgraph ledger[wallet_transactions]
    t1[+3000 topup]
    t2[+150 bonus]
    t3[-1200 payment]
    t4[+1200 refund]
    t5[-900 penalty]
  end
  ledger --> sum((SUM amount)) --> bal[Balance shown to the client]
```

| Kind | Sign | When |
|---|---|---|
| `topup` | + | card top-up settled |
| `bonus` | + | top-up of 3000 UAH or more: +5% |
| `payment` | - | booking paid from the wallet |
| `purchase` | - | package or shop order paid from the wallet |
| `refund` | + | paid booking cancelled, order failed, package cancelled |
| `penalty` | - | unpaid no-show (may go below zero) |
| `payout` | - | the center handed the remainder to the client in cash or by bank transfer |
| `writeoff` | - | the rest of a closed balance, usually bonuses |

Why a ledger: every number on the balance has a reason and a date, refunds are visible as their own rows, and the history cannot silently drift from the balance.

### Concurrency

Every change to one client's wallet first takes `pg_advisory_xact_lock(hashtext('wallet:' + userId))` inside the transaction. Two parallel payments from the same wallet are processed one after another, so the balance check and the debit cannot interleave and the wallet is never overspent.

```mermaid
sequenceDiagram
  participant A as Payment A
  participant B as Payment B
  participant DB as Postgres
  A->>DB: BEGIN, lock wallet:user1
  B->>DB: BEGIN, lock wallet:user1 (waits)
  A->>DB: balance 1000 >= 800, write -800
  A->>DB: COMMIT, lock released
  B->>DB: lock acquired, balance 200 < 800
  B->>DB: ROLLBACK: "not enough funds"
```

## Card payments and settlement

Every card payment is a row in `payments` with a purpose. The provider is chosen with `PAYMENT_PROVIDER`; the rest of the system does not know which one is active.

| Provider | What the client sees | Who decides the outcome |
|---|---|---|
| `test` (default) | a card form on `/dashboard/pay/<id>` that accepts only the test cards below | the server, by card number |
| `monobank` | the bank's own payment page | the bank; the server reads the status from the bank API |

An unknown provider name or a missing token stops card payments with a clear message. The system never falls back to test cards by itself, and test cards stop working as soon as another provider is active.

### Test cards

Any future expiry date and any 3-digit CVC work.

| Card | Result |
|---|---|
| `4242 4242 4242 4242` | payment succeeds |
| `4000 0027 6000 3184` | asks for a bank code (`123456`) |
| `4000 0000 0000 9995` | not enough funds |
| `4000 0000 0000 0002` | bank declines |

Any other number is refused in the browser before it is sent, so a real card cannot get into the test mode. Only the last four digits are stored. After a decline the client can try another card; five failed attempts close the payment.

### Going live with monobank

1. Free test token: sign in at `api.monobank.ua` and create a test token. In the bank's test mode any card number that passes the Luhn check works and no money moves.
2. Vercel variables: `PAYMENT_PROVIDER=monobank`, `MONOBANK_TOKEN` (Sensitive), `NEXT_PUBLIC_APP_URL` (https). Redeploy and make a test payment.
3. For real money sign the acquiring contract, replace `MONOBANK_TOKEN` with the live token and redeploy. The code does not change.

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant App as Calma
  participant B as monobank
  C->>App: "Go to the bank page"
  App->>B: create invoice (amount, payment id, webhook)
  B-->>App: invoice id, page address
  App-->>C: redirect to the bank page
  C->>B: card details (never seen by Calma)
  B->>App: signed webhook (X-Sign)
  App->>App: verify the ECDSA signature
  App->>B: read the invoice status
  B-->>App: status, amount, currency, reference
  App->>App: compare with the payment, settle once
  C->>App: returns to /dashboard/pay/id, sees the receipt
```

- The webhook is only a signal. The status is always read from the bank, so the order of webhooks does not matter.
- Amount, currency and payment id must match; otherwise nothing is settled and `payment.mismatch` is written to the activity log.
- If the webhook is lost, the payment page checks the status itself, and the daily cron reconciles all open payments.
- An invoice lives for one hour. Payments that were not started within 30 minutes are closed, and reserved shop stock is released.
- Money that arrives after a payment was closed goes to the client's wallet.
- Refunds for cancelled bookings and packages go to the wallet, not to the card.

### Returning the remainder

A client with money in the wallet cannot delete the account, so the owner can close the balance: Clients → Money left in wallets → Return the remainder. Code: `src/features/return-balance`.

- Calma does not send the money. The owner hands it over in cash or by bank transfer and records the amount.
- The suggested amount leaves out bonuses; the owner can change it. Whatever is not handed over is written off, so the balance becomes exactly 0.
- The form sends the balance the owner saw. If it has changed, or the button was pressed twice, nothing is written.
- The operation is written to the activity log as `wallet.returned` with the balance, both amounts and the method, and the client gets a notification.
- The owner cannot close their own balance.

Requirements, threats and acceptance checks: [Payment Specification](Payment-Specification).

Another bank is added by implementing `IPaymentGateway` (`src/entities/payment/model/gateway.types.ts`) and registering it in `gateway.service.ts`.

### Payment states

```mermaid
stateDiagram-v2
  [*] --> pending: payment created
  pending --> paid: provider confirms
  pending --> failed: too many declines or time expired
  pending --> cancelled: client leaves
  failed --> paid: late bank confirmation, money to the wallet
  cancelled --> paid: late bank confirmation, money to the wallet
  paid --> [*]
  failed --> [*]
  cancelled --> [*]
```

`finishPayment` runs `UPDATE payments SET status = ... WHERE id = ? AND status = 'pending'`. Only one caller can move a payment out of `pending`; a repeated callback or a double click gets nothing back and does nothing. That is what "settles exactly once" means.

```mermaid
sequenceDiagram
  autonumber
  participant Pr as Provider / test bank
  participant St as settlePayment()
  participant DB as Postgres
  participant N as notify()
  Pr->>St: paymentId, outcome
  St->>DB: BEGIN
  St->>DB: UPDATE payments ... WHERE status = 'pending'
  alt already settled
    St-->>Pr: nothing to do
  else first settlement
    St->>DB: audit_log: payment.settled
    St->>DB: lock wallet
    St->>DB: apply the purpose (see table)
    St->>DB: COMMIT
    St->>N: notify the client (only after commit)
  end
```

The client is notified **after** the commit, so nobody gets an email about money that was rolled back.

| Purpose | On success | Edge case |
|---|---|---|
| `topup` | `+amount` topup, plus bonus from 3000 UAH | - |
| `appointment` | booking becomes paid by card | booking was cancelled while paying → full refund to the wallet |
| `package` | package and its session credits are granted | - |
| `support` | support subscription for a fixed number of days | - |
| `order` | order moves `awaiting_payment → paid` | order no longer awaiting payment → refund; failed payment → order cancelled and stock released |

## Packages

```mermaid
erDiagram
  packages ||--|{ package_items : contains
  package_items }o--|| services : "N sessions of"
  packages ||--o{ client_packages : "bought as"
  client_packages ||--|{ client_package_credits : "has credits"
  client_package_credits }o--|| services : "for"
```

- Buying a package creates `client_packages` with an expiry date and one credit row per service (`total`, `used`).
- Booking with the "package" method uses one credit inside the booking transaction.
- Cancelling such a booking returns the credit.
- Cancelling a whole package refunds the unused part to the wallet.

## Shop orders

```mermaid
stateDiagram-v2
  [*] --> awaiting_payment: card checkout started
  [*] --> paid: paid from wallet or gift
  awaiting_payment --> paid: card settled
  awaiting_payment --> cancelled: card failed, stock released
  paid --> ready: packed at the pickup location
  ready --> completed: picked up
  awaiting_payment --> cancelled: client cancels
  paid --> cancelled: client cancels, refund to wallet
  ready --> cancelled: client cancels, refund to wallet
```

Gift orders (rewards for habit streaks) are never refunded in money. Stock goes back to the shelf on every cancellation.

Stock is reserved atomically with `UPDATE products SET stock = stock - n WHERE id = ? AND stock >= n`, so two buyers cannot take the last item.

## Rules worth remembering

- Prices are whole hryvnias (integers), no floating point.
- A refund is a new positive row, never an edit of the old one.
- Payment, booking and wallet changes for one action are always one transaction.
- Every settlement is in the activity log with purpose, amount and outcome.

## Gift certificates

Code: `src/entities/certificate`, `src/features/gift-certificate`.

- Sold by card only. Wallet money may include bonuses, and a certificate would turn them into money that can be paid out.
- The row is created as `awaiting_payment`, becomes `active` when the payment is settled, or `cancelled` when it fails.
- The code has 12 random characters. The database keeps its hash for search and an encrypted copy for the buyer.
- Activation is one conditional update, so a code works once even when two people enter it together. Attempts are limited to 8 in 10 minutes.

## Invitation bonus

The invited client is linked at sign-up. The bonus is written in the same transaction that completes their first visit from 300 UAH, once per invited client, and has the kind `bonus`, so it is left out when a balance is paid out.

## Pay of masters

Pay = the sum of `full price x percentage` over completed visits; the percentage is taken for the month of each visit from `master_rates`.

The full price is the price before the loyalty discount and the promo code (`fullPrice` in `src/entities/payroll`), restored from the discount saved in the booking, so a later change of the service price does not touch it. A free first visit has no saved price, so it counts at the current price of the service.
