import assert from "node:assert/strict";
import test from "node:test";
import { canChangeStatus } from "../src/entities/appointment/lib/status.util";
import { summarizeClients } from "../src/entities/appointment/lib/clients.util";
import type { AppointmentView } from "../src/entities/appointment/model/appointment.types";
import { decideSignUpRole } from "../src/shared/services/auth/sign-up-role.util";

const now = new Date("2026-12-19T10:00:00Z");
const base = { hasOwner: false, invite: null, email: "a@b.c", now };

test("реєстрація: особистий акаунт - клієнт", () => {
  assert.deepEqual(decideSignUpRole({ ...base, accountType: "personal" }), { ok: true, role: "client" });
});

test("реєстрація: бізнес-акаунт стає власником, лише якщо власника ще немає", () => {
  assert.deepEqual(decideSignUpRole({ ...base, accountType: "business" }), { ok: true, role: "admin" });
  assert.equal(decideSignUpRole({ ...base, accountType: "business", hasOwner: true }).ok, false);
});

test("реєстрація: працівник - лише за чинним запрошенням на свою пошту", () => {
  const invite = { email: "a@b.c", expiresAt: new Date("2026-12-20T00:00:00Z"), acceptedAt: null };
  assert.deepEqual(decideSignUpRole({ ...base, accountType: "personal", invite }), { ok: true, role: "staff" });
  assert.equal(decideSignUpRole({ ...base, accountType: "personal", invite, email: "x@y.z" }).ok, false);
  assert.equal(decideSignUpRole({ ...base, accountType: "personal", invite: { ...invite, expiresAt: now } }).ok, false);
  assert.equal(decideSignUpRole({ ...base, accountType: "personal", invite: { ...invite, acceptedAt: now } }).ok, false);
});

test("майстер керує лише своїми записами", () => {
  assert.equal(canChangeStatus("pending", "confirmed", { role: "staff", isOwner: false, isMaster: true }), true);
  assert.equal(canChangeStatus("confirmed", "completed", { role: "staff", isOwner: false, isMaster: true }), true);
  assert.equal(canChangeStatus("pending", "confirmed", { role: "staff", isOwner: false, isMaster: false }), false);
  assert.equal(canChangeStatus("completed", "cancelled", { role: "staff", isOwner: false, isMaster: true }), false);
});

function appt(partial: Partial<AppointmentView>): AppointmentView {
  return {
    id: Math.random().toString(36),
    serviceId: "s",
    clientId: "c",
    masterId: "m",
    clientName: "Марія",
    clientEmail: "m@x.ua",
    serviceName: "Масаж",
    masterName: "Олена",
    paymentStatus: "unpaid",
    paymentMethod: "onsite",
    arrivedLate: false,
    lateCancel: false,
    startsAt: now,
    endsAt: now,
    status: "completed",
    price: 800,
    ...partial,
  };
}

test("клієнтська база: візити без скасованих, сума лише за завершені, наступний візит", () => {
  const future = new Date("2026-12-25T10:00:00Z");
  const past = new Date("2026-12-01T10:00:00Z");
  const [client] = summarizeClients(
    [
      appt({ startsAt: past }),
      appt({ startsAt: future, status: "confirmed" }),
      appt({ startsAt: past, status: "cancelled" }),
    ],
    now,
  );
  assert.equal(client.visits, 2);
  assert.equal(client.spent, 800);
  assert.equal(client.lastVisit?.getTime(), past.getTime());
  assert.equal(client.nextVisit?.getTime(), future.getTime());
});
