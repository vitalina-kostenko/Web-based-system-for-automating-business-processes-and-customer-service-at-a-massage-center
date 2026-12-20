import assert from "node:assert/strict";
import { test } from "node:test";
import { ROLE_LABELS, ROLES, toRole } from "@/shared/constants/roles.constants";

test("roles: client, staff (master), admin (owner) and support", () => {
  assert.deepEqual([...ROLES], ["client", "staff", "admin", "support"]);
  assert.equal(ROLE_LABELS.support, "Підтримка");
  assert.equal(ROLE_LABELS.client, "Клієнт");
  assert.equal(ROLE_LABELS.staff, "Майстер");
  assert.equal(ROLE_LABELS.admin, "Адміністратор");
});

test("unknown or missing role falls back to client (least privilege)", () => {
  assert.equal(toRole("admin"), "admin");
  assert.equal(toRole("staff"), "staff");
  assert.equal(toRole("client"), "client");
  assert.equal(toRole("support"), "support");
  assert.equal(toRole("superuser"), "client");
  assert.equal(toRole(undefined), "client");
});
