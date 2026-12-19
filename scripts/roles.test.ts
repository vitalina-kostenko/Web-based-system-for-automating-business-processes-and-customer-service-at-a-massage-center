import assert from "node:assert/strict";
import { test } from "node:test";
import { roleLabels, roles, toRole } from "../src/shared/config/roles.config";

test("system has exactly two actors: client and admin", () => {
  assert.deepEqual([...roles], ["client", "admin"]);
  assert.equal(roleLabels.client, "Клієнт");
  assert.equal(roleLabels.admin, "Адміністратор");
});

test("unknown or missing role falls back to client (least privilege)", () => {
  assert.equal(toRole("admin"), "admin");
  assert.equal(toRole("client"), "client");
  assert.equal(toRole("superuser"), "client");
  assert.equal(toRole(undefined), "client");
});
