# Roles and Access

| Role | How it appears | What it sees |
|---|---|---|
| `client` | regular sign-up, "Personal" account type | own bookings, wallet, packages, chat, shop, habits |
| `admin` | sign-up with the "Business / team" type, only while the center has no owner | the whole center: calendar, team, services, analytics, activity log |
| `staff` | only by the owner's invitation | own sessions and own clients |
| `support` | only by the owner's invitation | client conversations in chat |

## Access matrix

| Area | client | staff (master) | support | admin (owner) |
|---|:-:|:-:|:-:|:-:|
| Book, reschedule, cancel own visits | ✓ | | | |
| Wallet, packages, shop, habits | ✓ | | | |
| Chat | with support and own master | with own clients | all support threads | all |
| Today's schedule, own sessions | | ✓ | | |
| Confirm / complete / no-show | | own bookings | | all bookings |
| Rate a client | | own visits | | |
| Edit own master profile | | ✓ | | ✓ |
| Calendar, all bookings, clients | | | | ✓ |
| Services, schedules, promo codes, shop | | | | ✓ |
| Team invitations | | | | ✓ |
| Analytics and activity log | | | | ✓ |

## How the server decides a role at sign-up

```mermaid
flowchart TD
  s([Sign-up request]) --> inv{Invite token in the link?}
  inv -- yes --> used{Already used?}
  used -- yes --> e1[Refused: invite already used]
  used -- no --> exp{Expired, 7 days?}
  exp -- yes --> e2[Refused: ask the owner for a new one]
  exp -- no --> mail{Email equals the invited email?}
  mail -- no --> e3[Refused: invite sent to another email]
  mail -- yes --> r1[Role from the invite:<br/>staff or support]
  inv -- no --> type{Account type}
  type -- personal --> r2[client]
  type -- business --> owner{Center already has an owner?}
  owner -- yes --> e4[Refused: ask the owner for an invite]
  owner -- no --> r3[admin]
```

The decision is a pure function (`decideSignUpRole`), unit-tested for every branch, and called from the Better Auth `databaseHooks.user.create.before` hook, so no request can skip it.

## Team invitation

```mermaid
sequenceDiagram
  autonumber
  actor O as Owner
  participant S as Calma
  participant DB as Postgres
  actor M as New master
  O->>S: Team → email + master profile + role
  S->>S: random token (shown once)
  S->>DB: staff_invites: SHA-256(token), email, 7-day expiry
  S-->>O: invite link /sign-up?invite=token
  O-->>M: sends the link
  M->>S: opens the link
  S->>DB: find invite by hash, still open?
  S-->>M: form with the invited email filled in and locked
  M->>S: name, password, consent
  S->>DB: role decided, account created, invite accepted, master linked to the account
```

Only the hash of the token is stored, so a leaked database does not leak usable invite links.

## Rules
- The role is **never taken from the form**. The server decides it: `src/shared/services/auth/sign-up-role.util.ts`.
- An invitation is valid for 7 days and only for the invited email; the token is stored as a hash. The sign-up page fills in the invited email and locks the field.
- Pages and server actions are guarded by `requireUser`, `requireStaff`, `requireSupport`, `requireAdmin` (`src/shared/services/auth/session.service.ts`).
- Every booking action checks that the booking belongs to this client or this master.
- The owner account cannot be deleted from the dashboard.

## Demo accounts
The demo database has `admin@calma.test`, `staff@calma.test`, `support@calma.test` and `client@calma.test`.
Passwords are not published in the wiki; change them before a public demo.
