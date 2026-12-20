# Roles and Access

| Role | How it appears | What it sees |
|---|---|---|
| `client` | regular sign-up, "Personal" account type | own bookings, wallet, packages, chat, shop, habits |
| `admin` | sign-up with the "Business / team" type, only while the center has no owner | the whole center: calendar, team, services, analytics, activity log |
| `staff` | only by the owner's invitation | own sessions and own clients |
| `support` | only by the owner's invitation | client conversations in chat |

## Rules
- The role is **never taken from the form**. The server decides it: `src/shared/services/auth/sign-up-role.util.ts`.
- An invitation is valid for 7 days and only for the invited email; the token is stored as a hash. The sign-up page fills in the invited email and locks the field.
- Pages and server actions are guarded by `requireUser`, `requireStaff`, `requireSupport`, `requireAdmin` (`src/shared/services/auth/session.service.ts`).
- Every booking action checks that the booking belongs to this client or this master.
- The owner account cannot be deleted from the dashboard.

## Demo accounts
The demo database has `admin@calma.test`, `staff@calma.test`, `support@calma.test` and `client@calma.test`.
Passwords are not published in the wiki; change them before a public demo.
