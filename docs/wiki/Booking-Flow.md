# Booking Flow

Booking is the heart of Calma. This page follows one booking from the form to the database and explains every rule it passes through.

Code: `src/features/book-appointment/api/booking.service.ts`, `src/entities/appointment/lib/*`, `src/entities/appointment/api/availability.service.ts`.

## 1. What the client chooses

```mermaid
flowchart LR
  city[City] --> service[Service]
  service --> master{Master}
  master -->|opened from a master page| fixed[Master is fixed,<br/>only their services are listed]
  master -->|free choice| any[Masters who perform<br/>this service in the city]
  fixed --> day[Day with free windows]
  any --> day
  day --> time[Free time slot]
  time --> pay[Payment method]
  pay --> promo[Optional promo code]
  promo --> submit((Book))
```

## 2. How free slots are calculated

Slots are never trusted from the browser. The server rebuilds them from the master's schedule each time.

```mermaid
flowchart TD
  start([date, master, service duration]) --> sched{Does the master<br/>work this weekday?}
  sched -- no --> empty[No slots]
  sched -- yes --> grid[Make 30-minute steps<br/>from start to end of the working day]
  grid --> fit[Drop slots where<br/>start + duration > end of day]
  fit --> past[Drop slots already in the past]
  past --> busy[Load pending and confirmed bookings<br/>of this master on that day]
  busy --> overlap[Drop slots overlapping<br/>any busy interval]
  overlap --> result([Free slots])
```

`slots.util.ts` is a pure function, so it is covered by fast unit tests: overlaps at the edges, a service longer than the rest of the day, a day off, past time on the current day.

## 3. The booking transaction

Two clients can press "Book" for the same slot at the same moment. Calma serialises bookings **per master** with a Postgres advisory lock, re-checks the slot inside the lock, and only then writes.

```mermaid
sequenceDiagram
  autonumber
  actor C as Client
  participant S as bookAppointment()
  participant DB as Postgres
  C->>S: service, master, date, time, method, promo
  S->>DB: master active? performs the service?
  S->>DB: loyalty discount, promo code check, package credits
  S->>DB: count future bookings (max 3)
  S->>DB: BEGIN + pg_advisory_xact_lock(hashtext(masterId))
  Note over S,DB: Other bookings for this master wait here
  S->>DB: rebuild free slots inside the lock
  alt slot taken meanwhile
    S-->>C: "This time is already taken"
  else slot free
    S->>S: price = free first visit ? 0 : price - loyalty %
    S->>DB: claim promo (UPDATE used_count WHERE used_count < max_uses)
    S->>S: price -= promo, remember promo_discount
    S->>S: check the method is allowed (wallet balance, package, prepay rule)
    opt wallet
      S->>DB: lock wallet, write payment entry
    end
    opt package
      S->>DB: use one package credit
    end
    S->>DB: INSERT appointment (status pending, notes encrypted)
    S->>DB: COMMIT (lock released)
    S-->>C: booked
  end
```

Everything inside the lock is one transaction: if the promo limit is reached or the wallet is short, nothing is written and no promo use is consumed.

## 4. Price calculation

```mermaid
flowchart LR
  base[Service price] --> first{Free first visit tag<br/>and no previous visits?}
  first -- yes --> zero[Price 0]
  first -- no --> loyal[Minus loyalty discount<br/>Bronze 0% / Silver 5% / Gold 10%]
  loyal --> pc{Promo code and<br/>not paid by package?}
  pc -- yes --> promo[Minus promo<br/>percent or fixed amount]
  pc -- no --> final
  promo --> final[Final price<br/>stored in the booking]
  zero --> final
```

Price, discount percent, promo code and the promo discount amount are frozen in the booking row, so later price changes never rewrite history and the promo analytics stay exact.

### Loyalty tiers

Points are earned from completed visits: 1 point per 10 UAH.

| Tier | From points | Discount |
|---|---|---|
| Bronze | 0 | 0% |
| Silver | 300 | 5% |
| Gold | 800 | 10% |

## 5. Payment methods and when they are allowed

| Method | Available when |
|---|---|
| Package | the client has an unused session of this service in an active package |
| Wallet | the balance covers the price (or the visit is free) |
| Card | the visit is not free (test provider in this deployment) |
| On site | the client's reliability tier is not "prepay" (or the visit is free) |

### Client reliability

Computed from the last 12 months of visits, it protects the center from clients who do not show up.

```mermaid
flowchart LR
  v[Visits in the last year] --> s["score = 100<br/>- 25 x no-shows<br/>- 10 x late cancels<br/>- 5 x late arrivals"]
  s --> t{Tier}
  t -->|3+ completed, nothing bad| top[Top client]
  t -->|score >= 80| rel[Reliable]
  t -->|score >= 50| reg[Regular]
  t -->|score < 50| pre[Prepay required:<br/>paying on site is off]
```

## 6. Status machine

```mermaid
stateDiagram-v2
  [*] --> pending: booked / rescheduled
  pending --> confirmed: master or admin confirms
  pending --> cancelled: client, master or admin
  confirmed --> completed: after the visit
  confirmed --> cancelled: client, master or admin
  confirmed --> no_show: only after the start time
  completed --> [*]
  cancelled --> [*]
  no_show --> [*]
```

| Who | May change |
|---|---|
| Admin | any allowed transition |
| Master (staff linked to the master) | any allowed transition of their own bookings |
| Client | only their own booking, only to `cancelled` |

Terminal states (`completed`, `cancelled`, `no_show`) can never change again. Rescheduling moves a `pending` or `confirmed` booking to a new time and sets it back to `pending`, so the master confirms the new time.

## 7. Cancellation and no-show money rules

```mermaid
flowchart TD
  cancel([Booking cancelled]) --> late{Cancelled by the client<br/>less than 24 h before?}
  late -- yes --> mark[Marked as late cancel:<br/>lowers reliability]
  late -- no --> paid
  mark --> paid{Was it paid?}
  paid -- wallet or card --> refund[Full amount back<br/>to the wallet]
  paid -- package --> credit[Session returned<br/>to the package]
  paid -- not paid --> nothing[Nothing to return]

  noshow([Marked as no-show]) --> started{Visit start time passed?}
  started -- no --> refuse[Refused]
  started -- yes --> unpaid{Unpaid?}
  unpaid -- yes --> penalty[Price charged from the wallet<br/>balance may go negative]
  unpaid -- no --> keep[Payment kept]
```

All money moves happen in the same transaction as the status change, under the wallet lock.

## 8. After the booking

```mermaid
flowchart LR
  b[Booking created] --> n1[Client: notification + email + Telegram]
  b --> n2[Master: notification about a new booking]
  b --> audit[Activity log entry]
  b --> cal[Visit calendar and .ics export]
  b --> remind[Daily cron: reminder one day before]
  remind --> visit[Visit]
  visit --> review[Client review]
  visit --> rating[Master rates the client]
```

## Limits that protect the flow

| Limit | Value |
|---|---|
| Future bookings per client | 3 |
| Booking attempts | 10 per minute per user |
| Promo code use | atomic, never above `max_uses` |
| Same slot, same master | impossible, advisory lock + re-check |

## Time off of a master

`master_time_off` holds whole days (`from_date`, `to_date`). `getWorkWindow` returns no working hours for such a day, so booking, rescheduling, auto-booking and the Telegram bot all stop offering it.

- Adding days takes the same per-master lock as booking. A booking made at that moment is either refused or included in the list of affected clients.
- Booked clients get a message. In "My bookings" they can pick another master of the same city who offers the service and is free at the same time (`replaceMaster`), choose another time, or cancel.
- A booking for such a day cannot be confirmed, the waitlist is not invited to it, and the Telegram reminder says that the master is away.
- When the days off are removed, clients who are still booked and the waitlist get a message.
- Cancelling such a visit is never counted as a late cancellation.

## Time zone

The server works in `Europe/Kyiv` (`instrumentation.ts`). Without it a UTC host would read "09:00" in a schedule as 11:00 in Kyiv.
