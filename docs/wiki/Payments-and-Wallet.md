# Payments and Wallet

Money in Calma follows two simple ideas: **the wallet is a ledger** (balance is never stored, only computed) and **a payment settles exactly once** (a conditional update decides who wins).

Code: `src/entities/wallet`, `src/entities/payment`, `src/features/checkout/api/settle.service.ts`, `src/features/purchase`.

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

The card provider is pluggable (`PAYMENT_PROVIDER`); this deployment uses `mock`, a test checkout page. Every card payment is a row in `payments` with a purpose.

```mermaid
stateDiagram-v2
  [*] --> pending: payment created
  pending --> paid: provider confirms
  pending --> failed: provider declines
  pending --> cancelled: client leaves
  paid --> [*]
  failed --> [*]
  cancelled --> [*]
```

`finishPayment` runs `UPDATE payments SET status = ... WHERE id = ? AND status = 'pending'`. Only one caller can move a payment out of `pending`; a repeated callback or a double click gets nothing back and does nothing. That is what "settles exactly once" means.

```mermaid
sequenceDiagram
  autonumber
  participant Pr as Provider / mock checkout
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
