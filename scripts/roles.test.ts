import assert from "node:assert/strict";
import { test } from "node:test";
import { roleLabels, roles, toRole } from "../src/shared/config/roles.config";

test("roles: client, staff (master of the team) and admin (owner)", () => {
  assert.deepEqual([...roles], ["client", "staff", "admin"]);
  assert.equal(roleLabels.client, "Клієнт");
  assert.equal(roleLabels.staff, "Майстер");
  assert.equal(roleLabels.admin, "Адміністратор");
});

test("unknown or missing role falls back to client (least privilege)", () => {
  assert.equal(toRole("admin"), "admin");
  assert.equal(toRole("staff"), "staff");
  assert.equal(toRole("client"), "client");
  assert.equal(toRole("superuser"), "client");
  assert.equal(toRole(undefined), "client");
});
