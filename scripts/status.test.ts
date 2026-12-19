import assert from "node:assert/strict";
import { test } from "node:test";
import { canChangeStatus, isEditable } from "../src/entities/appointment/lib/status.util";

const admin = { role: "admin", isOwner: false } as const;
const owner = { role: "client", isOwner: true } as const;
const stranger = { role: "client", isOwner: false } as const;

test("admin follows the lifecycle pending -> confirmed -> completed", () => {
  assert.equal(canChangeStatus("pending", "confirmed", admin), true);
  assert.equal(canChangeStatus("confirmed", "completed", admin), true);
});

test("pending cannot be completed directly", () => {
  assert.equal(canChangeStatus("pending", "completed", admin), false);
});

test("finished and cancelled appointments are final", () => {
  assert.equal(canChangeStatus("completed", "cancelled", admin), false);
  assert.equal(canChangeStatus("cancelled", "pending", admin), false);
  assert.equal(canChangeStatus("completed", "cancelled", owner), false);
});

test("client can only cancel own appointment", () => {
  assert.equal(canChangeStatus("pending", "cancelled", owner), true);
  assert.equal(canChangeStatus("confirmed", "cancelled", owner), true);
  assert.equal(canChangeStatus("pending", "confirmed", owner), false);
  assert.equal(canChangeStatus("pending", "cancelled", stranger), false);
});

test("only pending and confirmed appointments are editable", () => {
  assert.equal(isEditable("pending"), true);
  assert.equal(isEditable("confirmed"), true);
  assert.equal(isEditable("completed"), false);
  assert.equal(isEditable("cancelled"), false);
});
